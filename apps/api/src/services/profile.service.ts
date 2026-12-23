import { env } from "../config/env.js";
import { mapMockProfile } from "../mappers/profile.mapper.js";
import { mapSocialFetchProfile } from "../mappers/socialfetch-profile.mapper.js";
import type { ProfileProvider } from "../types/provider.js";
import type { Profile } from "../types/profile.js";
import { normalizeLinkedInProfileUrl } from "../utils/linkedin-url.js";
import { extractLinkedInProfileIdentifier } from "../utils/linkedin-url.js";
import { AppError } from "../middleware/error.middleware.js";

export interface ProfileCacheRepository {
  findValidByIdentifier(profileIdentifier: string): Promise<Profile | null>;
  upsert(profile: Omit<Profile, "createdAt" | "updatedAt">): Promise<Profile>;
}

export interface ProfileLookupResult {
  profile: Profile;
  cached: boolean;
}

export class ProfileService {
  constructor(
    private readonly provider: ProfileProvider,
    private readonly repository: ProfileCacheRepository,
  ) {}

  async getProfile(profileUrl: string): Promise<ProfileLookupResult> {
    const normalizedUrl = normalizeLinkedInProfileUrl(profileUrl);
    const profileIdentifier = extractLinkedInProfileIdentifier(normalizedUrl);

    let cachedProfile: Profile | null;
    try {
      cachedProfile =
        await this.repository.findValidByIdentifier(profileIdentifier);
    } catch {
      throw new AppError(
        503,
        "DATABASE_UNAVAILABLE",
        "Profile cache is unavailable",
      );
    }

    if (cachedProfile?.source === this.provider.source) {
      return { profile: cachedProfile, cached: true };
    }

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

    return { profile: savedProfile, cached: false };
  }
}
