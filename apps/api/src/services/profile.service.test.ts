import { describe, expect, it, vi } from "vitest";
import type { ProfileProvider } from "../types/provider.js";
import type { Profile } from "../types/profile.js";
import {
  ProfileService,
  type ProfileCacheRepository,
} from "./profile.service.js";

function createCachedProfile(): Profile {
  const now = new Date();
  return {
    linkedinUrl: "https://www.linkedin.com/in/alex-morgan/",
    profileIdentifier: "alex-morgan",
    name: "Cached Person",
    headline: null,
    profileImage: null,
    location: null,
    summary: null,
    currentCompany: null,
    companyLogo: null,
    experiences: [],
    educations: [],
    skills: [],
    source: "mock",
    fetchedAt: now,
    expiresAt: new Date(now.getTime() + 86_400_000),
    createdAt: now,
    updatedAt: now,
  };
}

describe("ProfileService", () => {
  it("returns a cache hit without calling the provider", async () => {
    const cachedProfile = createCachedProfile();
    const provider: ProfileProvider = {
      source: "mock",
      getProfile: vi.fn(),
    };
    const repository: ProfileCacheRepository = {
      findValidByIdentifier: vi.fn().mockResolvedValue(cachedProfile),
      upsert: vi.fn(),
    };
    const service = new ProfileService(provider, repository);

    const result = await service.getProfile(
      "https://www.linkedin.com/in/alex-morgan/",
    );

    expect(result.cached).toBe(true);
    expect(result.profile.name).toBe("Cached Person");
    expect(provider.getProfile).not.toHaveBeenCalled();
  });

  it("calls the provider and upserts on cache miss", async () => {
    const provider: ProfileProvider = {
      source: "mock",
      getProfile: vi.fn().mockResolvedValue({
        fullName: "Fresh Person",
        linkedinUrl: "https://www.linkedin.com/in/alex-morgan/",
        headline: null,
        profileImage: null,
        location: null,
        summary: null,
        currentCompany: null,
        companyLogo: null,
        experiences: [],
        educations: [],
        skills: [],
      }),
    };

    const repository: ProfileCacheRepository = {
      findValidByIdentifier: vi.fn().mockResolvedValue(null),
      upsert: vi.fn().mockImplementation(async (profile) => ({
        ...profile,
        createdAt: new Date(),
        updatedAt: new Date(),
      })),
    };

    const service = new ProfileService(provider, repository);

    const result = await service.getProfile(
      "https://www.linkedin.com/in/alex-morgan/",
    );

    expect(result.cached).toBe(false);
    expect(result.profile.name).toBe("Fresh Person");
    expect(provider.getProfile).toHaveBeenCalledOnce();
    expect(repository.upsert).toHaveBeenCalledOnce();
  });

  it("refreshes a cached mock profile when SocialFetch is selected", async () => {
    const provider: ProfileProvider = {
      source: "socialfetch",
      getProfile: vi.fn().mockResolvedValue({
        data: {
          lookupStatus: "found",
          profile: {
            handle: "alex-morgan",
            fullName: "Live Person",
          },
        },
      }),
    };

    const repository: ProfileCacheRepository = {
      findValidByIdentifier: vi.fn().mockResolvedValue(createCachedProfile()),
      upsert: vi.fn().mockImplementation(async (profile) => ({
        ...profile,
        createdAt: new Date(),
        updatedAt: new Date(),
      })),
    };

    const service = new ProfileService(provider, repository);

    const result = await service.getProfile(
      "https://www.linkedin.com/in/alex-morgan/",
    );

    expect(result.cached).toBe(false);
    expect(result.profile.name).toBe("Live Person");
    expect(result.profile.source).toBe("socialfetch");
    expect(provider.getProfile).toHaveBeenCalledOnce();
    expect(repository.upsert).toHaveBeenCalledOnce();
  });

  it("maps database lookup failures to a service error", async () => {
    const provider: ProfileProvider = {
      source: "mock",
      getProfile: vi.fn(),
    };

    const repository: ProfileCacheRepository = {
      findValidByIdentifier: vi
        .fn()
        .mockRejectedValue(new Error("MongoDB unavailable")),
      upsert: vi.fn(),
    };

    const service = new ProfileService(provider, repository);

    await expect(
      service.getProfile("https://www.linkedin.com/in/alex-morgan/"),
    ).rejects.toMatchObject({
      statusCode: 503,
      code: "DATABASE_UNAVAILABLE",
    });
  });
});
