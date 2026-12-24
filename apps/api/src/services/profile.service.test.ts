import { describe, expect, it, vi } from "vitest";
import type { ProfileProvider } from "../types/provider.js";
import type { Profile } from "../types/profile.js";
import type { ProfileCache } from "../config/profile-cache.js";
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
      findByIdentifier: vi.fn().mockResolvedValue(cachedProfile),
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

  it("returns a Redis cache hit without querying MongoDB", async () => {
    const cachedProfile = createCachedProfile();
    const provider: ProfileProvider = {
      source: "mock",
      getProfile: vi.fn(),
    };
    const repository: ProfileCacheRepository = {
      findByIdentifier: vi.fn(),
      upsert: vi.fn(),
    };
    const cache: ProfileCache = {
      get: vi.fn().mockResolvedValue({ profile: cachedProfile, stale: false }),
      set: vi.fn(),
    };
    const service = new ProfileService(provider, repository, cache);

    const result = await service.getProfile(
      "https://www.linkedin.com/in/alex-morgan/",
    );

    expect(result.cached).toBe(true);
    expect(result.stale).toBe(false);
    expect(result.profile.name).toBe("Cached Person");
    expect(cache.get).toHaveBeenCalledWith("mock", "alex-morgan");
    expect(repository.findByIdentifier).not.toHaveBeenCalled();
  });

  it("hydrates Redis from MongoDB on a Mongo cache hit", async () => {
    const cachedProfile = createCachedProfile();
    const provider: ProfileProvider = {
      source: "mock",
      getProfile: vi.fn(),
    };
    const repository: ProfileCacheRepository = {
      findByIdentifier: vi.fn().mockResolvedValue(cachedProfile),
      upsert: vi.fn(),
    };
    const cache: ProfileCache = {
      get: vi.fn().mockResolvedValue(null),
      set: vi.fn().mockResolvedValue(undefined),
    };
    const service = new ProfileService(provider, repository, cache);

    const result = await service.getProfile(
      "https://www.linkedin.com/in/alex-morgan/",
    );

    expect(result.cached).toBe(true);
    expect(result.stale).toBe(false);
    expect(cache.set).toHaveBeenCalledWith(cachedProfile, false);
    expect(provider.getProfile).not.toHaveBeenCalled();
  });

  it("serves expired MongoDB data as stale and refreshes Redis without calling the provider", async () => {
    const cachedProfile = {
      ...createCachedProfile(),
      expiresAt: new Date(Date.now() - 1000),
    };
    const provider: ProfileProvider = {
      source: "mock",
      getProfile: vi.fn(),
    };
    const repository: ProfileCacheRepository = {
      findByIdentifier: vi.fn().mockResolvedValue(cachedProfile),
      upsert: vi.fn(),
    };
    const cache: ProfileCache = {
      get: vi.fn().mockResolvedValue(null),
      set: vi.fn().mockResolvedValue(undefined),
    };
    const service = new ProfileService(provider, repository, cache);

    const result = await service.getProfile(
      "https://www.linkedin.com/in/alex-morgan/",
    );

    expect(result).toMatchObject({ cached: true, stale: true });
    expect(result.profile.expiresAt).toEqual(cachedProfile.expiresAt);
    expect(cache.set).toHaveBeenCalledWith(cachedProfile, true);
    expect(provider.getProfile).not.toHaveBeenCalled();
  });

  it("falls back to MongoDB if Redis read fails", async () => {
    const cachedProfile = createCachedProfile();
    const provider: ProfileProvider = {
      source: "mock",
      getProfile: vi.fn(),
    };
    const repository: ProfileCacheRepository = {
      findByIdentifier: vi.fn().mockResolvedValue(cachedProfile),
      upsert: vi.fn(),
    };
    const cache: ProfileCache = {
      get: vi.fn().mockRejectedValue(new Error("Redis unavailable")),
      set: vi.fn().mockResolvedValue(undefined),
    };
    const service = new ProfileService(provider, repository, cache);

    const result = await service.getProfile(
      "https://www.linkedin.com/in/alex-morgan/",
    );

    expect(result.cached).toBe(true);
    expect(result.profile.name).toBe("Cached Person");
    expect(repository.findByIdentifier).toHaveBeenCalledOnce();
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
      findByIdentifier: vi.fn().mockResolvedValue(null),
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

  it("force-refreshes a stale profile and replaces MongoDB and Redis data", async () => {
    const provider: ProfileProvider = {
      source: "socialfetch",
      getProfile: vi.fn().mockResolvedValue({
        data: {
          lookupStatus: "found",
          profile: {
            handle: "alex-morgan",
            fullName: "Updated Person",
          },
        },
      }),
    };
    const repository: ProfileCacheRepository = {
      findByIdentifier: vi.fn(),
      upsert: vi.fn().mockImplementation(async (profile) => ({
        ...profile,
        createdAt: new Date(),
        updatedAt: new Date(),
      })),
    };
    const cache: ProfileCache = {
      get: vi.fn(),
      set: vi.fn().mockResolvedValue(undefined),
    };
    const service = new ProfileService(provider, repository, cache);

    const result = await service.refreshProfile(
      "https://www.linkedin.com/in/alex-morgan/",
    );

    expect(result).toMatchObject({
      cached: false,
      stale: false,
      profile: { name: "Updated Person", source: "socialfetch" },
    });
    expect(provider.getProfile).toHaveBeenCalledOnce();
    expect(repository.findByIdentifier).not.toHaveBeenCalled();
    expect(repository.upsert).toHaveBeenCalledOnce();
    expect(cache.get).not.toHaveBeenCalled();
    expect(cache.set).toHaveBeenCalledWith(result.profile, false);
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
      findByIdentifier: vi.fn().mockResolvedValue(createCachedProfile()),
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
      findByIdentifier: vi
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
