import { describe, expect, it, vi } from "vitest";
import type { Profile } from "../types/profile.js";
import { UpstashProfileCache } from "./profile-cache.js";

function createProfile(expiresAt = new Date(Date.now() + 60_000)): Profile {
  const now = new Date();
  return {
    linkedinUrl: "https://www.linkedin.com/in/alex-morgan/",
    profileIdentifier: "alex-morgan",
    name: "Alex Morgan",
    headline: null,
    profileImage: null,
    location: null,
    summary: null,
    currentCompany: null,
    companyLogo: null,
    experiences: [],
    educations: [],
    skills: [],
    source: "socialfetch",
    fetchedAt: now,
    expiresAt,
    createdAt: now,
    updatedAt: now,
  };
}

describe("UpstashProfileCache", () => {
  it("stores profile data with a source-specific key and remaining TTL", async () => {
    const redis = {
      get: vi.fn(),
      set: vi.fn().mockResolvedValue("OK"),
      del: vi.fn(),
    };
    const cache = new UpstashProfileCache(redis, 3600);
    const profile = createProfile(new Date(Date.now() + 30_000));

    await cache.set(profile, false);

    expect(redis.set).toHaveBeenCalledOnce();
    const [key, value, options] = redis.set.mock.calls[0];
    expect(key).toBe("linkedin-profile:socialfetch:alex-morgan");
    expect(value).toEqual({ profile, stale: false });
    expect(options.ex).toBeGreaterThan(0);
    expect(options.ex).toBeLessThanOrEqual(30);
  });

  it("returns a valid cached profile with dates restored", async () => {
    const profile = createProfile();
    const redis = {
      get: vi.fn().mockResolvedValue({ profile, stale: false }),
      set: vi.fn(),
      del: vi.fn(),
    };
    const cache = new UpstashProfileCache(redis, 3600);

    const result = await cache.get("socialfetch", "alex-morgan");

    expect(result?.profile.profileIdentifier).toBe("alex-morgan");
    expect(result?.profile.expiresAt).toBeInstanceOf(Date);
    expect(result?.stale).toBe(false);
    expect(redis.get).toHaveBeenCalledWith(
      "linkedin-profile:socialfetch:alex-morgan",
    );
  });

  it("deletes expired or invalid cache values", async () => {
    const redis = {
      get: vi
        .fn()
        .mockResolvedValueOnce({
          profile: createProfile(new Date(Date.now() - 1000)),
          stale: false,
        })
        .mockResolvedValueOnce({ bad: true }),
      set: vi.fn(),
      del: vi.fn().mockResolvedValue(1),
    };
    const cache = new UpstashProfileCache(redis, 3600);

    expect(await cache.get("socialfetch", "alex-morgan")).toBeNull();
    expect(await cache.get("socialfetch", "alex-morgan")).toBeNull();
    expect(redis.del).toHaveBeenCalledTimes(2);
  });

  it("keeps stale data in Redis for a new TTL without changing its expiry", async () => {
    const profile = createProfile(new Date(Date.now() - 60_000));
    const redis = {
      get: vi.fn().mockResolvedValue({ profile, stale: true }),
      set: vi.fn().mockResolvedValue("OK"),
      del: vi.fn(),
    };
    const cache = new UpstashProfileCache(redis, 3600);

    const result = await cache.get("socialfetch", "alex-morgan");
    await cache.set(profile, true);

    expect(result?.stale).toBe(true);
    expect(result?.profile.expiresAt).toEqual(profile.expiresAt);
    expect(redis.set).toHaveBeenCalledWith(
      "linkedin-profile:socialfetch:alex-morgan",
      { profile, stale: true },
      { ex: 3600 },
    );
  });
});
