import { env } from "../config/env.js";
import { mapMockProfile } from "../mappers/profile.mapper.js";
import { mapSocialFetchProfile } from "../mappers/socialfetch-profile.mapper.js";
import type { ProfileProvider } from "../types/provider.js";
import type { Profile } from "../types/profile.js";
import { normalizeLinkedInProfileUrl } from "../utils/linkedin-url.js";
import { extractLinkedInProfileIdentifier } from "../utils/linkedin-url.js";
import { AppError } from "../middleware/error.middleware.js";
import type { ProfileCache } from "../config/profile-cache.js";

export interface ProfileRepository {
  findByIdentifier(profileIdentifier: string): Promise<Profile | null>;
  upsert(profile: Omit<Profile, "createdAt" | "updatedAt">): Promise<Profile>;
}

export interface ProfileLookupResult {
  profile: Profile;
  cached: boolean;
  stale: boolean;
}

export class ProfileService {
  constructor(
    private readonly provider: ProfileProvider,
    private readonly repository: ProfileRepository,
    private readonly cache?: ProfileCache,
  ) {}

  async getProfile(profileUrl: string): Promise<ProfileLookupResult> {
    const normalizedUrl = normalizeLinkedInProfileUrl(profileUrl);
    const profileIdentifier = extractLinkedInProfileIdentifier(normalizedUrl);

    if (this.cache) {
      try {
        const redisEntry = await this.cache.get(
          this.provider.source,
          profileIdentifier,
        );
        if (redisEntry) {
          return {
            profile: redisEntry.profile,
            cached: true,
            stale: redisEntry.stale,
          };
        }
      } catch {
        console.warn(
          "Redis profile cache read failed; falling back to MongoDB",
        );
      }
    }

    let cachedProfile: Profile | null;
    try {
      cachedProfile = await this.repository.findByIdentifier(profileIdentifier);
    } catch {
      throw new AppError(
        503,
        "DATABASE_UNAVAILABLE",
        "Profile cache is unavailable",
      );
    }

    if (cachedProfile?.source === this.provider.source) {
      const stale = cachedProfile.expiresAt <= new Date();
      await this.writeRedisCache(cachedProfile, stale);
      return { profile: cachedProfile, cached: true, stale };
    }

    return this.fetchAndSaveProfile(normalizedUrl);
  }

  async refreshProfile(profileUrl: string): Promise<ProfileLookupResult> {
    const normalizedUrl = normalizeLinkedInProfileUrl(profileUrl);
    return this.fetchAndSaveProfile(normalizedUrl);
  }

  private async fetchAndSaveProfile(
    normalizedUrl: string,
  ): Promise<ProfileLookupResult> {
    const rawProfile = await this.provider.getProfile(normalizedUrl);
    const expiresAt = new Date(
      Date.now() + env.PROFILE_CACHE_TTL_SECONDS * 1000,
    );
    const freshProfile =
      this.provider.source === "socialfetch"
        ? mapSocialFetchProfile(rawProfile, normalizedUrl, expiresAt)
        : mapMockProfile(rawProfile, normalizedUrl, expiresAt);

    let savedProfile: Profile;
    try {
      savedProfile = await this.repository.upsert(freshProfile);
    } catch {
      throw new AppError(
        503,
        "DATABASE_UNAVAILABLE",
        "Profile could not be saved",
      );
    }

    await this.writeRedisCache(savedProfile, false);
    return { profile: savedProfile, cached: false, stale: false };
  }

  private async writeRedisCache(
    profile: Profile,
    stale: boolean,
  ): Promise<void> {
    if (!this.cache) {
      return;
    }

    try {
      await this.cache.set(profile, stale);
    } catch {
      console.warn(
        "Redis profile cache write failed; MongoDB remains authoritative",
      );
    }
  }
}
