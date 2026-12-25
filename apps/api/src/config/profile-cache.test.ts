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
    const cache = new UpstashProfileCache(redis);
    const profile = createProfile(new Date(Date.now() + 30_000));

    await cache.set(profile);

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
    const cache = new UpstashProfileCache(redis);

    const result = await cache.get("socialfetch", "alex-morgan");

    expect(result?.profileIdentifier).toBe("alex-morgan");
    expect(result?.expiresAt).toBeInstanceOf(Date);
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
    const cache = new UpstashProfileCache(redis);

    expect(await cache.get("socialfetch", "alex-morgan")).toBeNull();
    expect(await cache.get("socialfetch", "alex-morgan")).toBeNull();
    expect(redis.del).toHaveBeenCalledTimes(2);
  });

  it("deletes stale data from Redis", async () => {
    const profile = createProfile();
    const redis = {
      get: vi.fn().mockResolvedValue({ profile, stale: true }),
      set: vi.fn().mockResolvedValue("OK"),
      del: vi.fn(),
    };
    const cache = new UpstashProfileCache(redis);

    const result = await cache.get("socialfetch", "alex-morgan");

    expect(result).toBeNull();
    expect(redis.del).toHaveBeenCalledWith(
      "linkedin-profile:socialfetch:alex-morgan",
    );
  });
});
