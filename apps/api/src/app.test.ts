import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import { createApp } from "./app.js";
import { MockProfileProvider } from "./providers/mock-profile.provider.js";
import type { Profile } from "./types/profile.js";
import type { ProfileCacheRepository } from "./services/profile.service.js";

class InMemoryProfileRepository implements ProfileCacheRepository {
  private readonly profiles = new Map<string, Profile>();

  expire(profileIdentifier: string): void {
    const profile = this.profiles.get(profileIdentifier.toLowerCase());
    if (profile) {
      this.profiles.set(profileIdentifier.toLowerCase(), {
        ...profile,
        expiresAt: new Date(Date.now() - 1000),
      });
    }
  }

  async findByIdentifier(profileIdentifier: string): Promise<Profile | null> {
    return this.profiles.get(profileIdentifier.toLowerCase()) ?? null;
  }

  async upsert(
    profile: Omit<Profile, "createdAt" | "updatedAt">,
  ): Promise<Profile> {
    const existing = this.profiles.get(profile.profileIdentifier);
    const now = new Date();
    const saved: Profile = {
      ...profile,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };
    this.profiles.set(saved.profileIdentifier, saved);
    return saved;
  }
}

function createTestApp() {
  return createApp({
    provider: new MockProfileProvider(),
    repository: new InMemoryProfileRepository(),
  });
}

describe("POST /api/v1/profiles", () => {
  it("returns a mock profile for a valid LinkedIn URL", async () => {
    const response = await request(createTestApp())
      .post("/api/v1/profiles")
      .send({ url: "https://www.linkedin.com/in/alex-morgan/" })
      .expect(200);

    expect(response.body.success).toBe(true);
    expect(response.body.data.id).toBe("alex-morgan");
    expect(response.body.data.name).toBe("Alex Morgan");
    expect(response.body.meta).toMatchObject({
      source: "mock",
      cached: false,
    });
  });

  it("rejects a non-LinkedIn URL", async () => {
    const response = await request(createTestApp())
      .post("/api/v1/profiles")
      .send({ url: "https://example.com/profile/alex-morgan" })
      .expect(400);

    expect(response.body).toEqual({
      success: false,
      error: {
        code: "INVALID_URL",
        message: "URL must be a valid LinkedIn profile URL",
      },
    });
  });

  it("rejects an arbitrary host with LinkedIn-like text", async () => {
    await request(createTestApp())
      .post("/api/v1/profiles")
      .send({ url: "https://linkedin.com.evil.example/in/alex-morgan/" })
      .expect(400);
  });

  it("returns cached metadata on the second lookup", async () => {
    const app = createTestApp();

    await request(app)
      .post("/api/v1/profiles")
      .send({ url: "https://www.linkedin.com/in/alex-morgan/" })
      .expect(200);

    const cachedResponse = await request(app)
      .post("/api/v1/profiles")
      .send({ url: "https://www.linkedin.com/in/alex-morgan/" })
      .expect(200);

    expect(cachedResponse.body.meta.cached).toBe(true);
  });

  it("marks an expired persistent profile as stale", async () => {
    const repository = new InMemoryProfileRepository();
    const app = createApp({
      provider: new MockProfileProvider(),
      repository,
    });

    await request(app)
      .post("/api/v1/profiles")
      .send({ url: "https://www.linkedin.com/in/alex-morgan/" })
      .expect(200);
    repository.expire("alex-morgan");

    const response = await request(app)
      .post("/api/v1/profiles")
      .send({ url: "https://www.linkedin.com/in/alex-morgan/" })
      .expect(200);

    expect(response.body.meta).toMatchObject({
      cached: true,
      stale: true,
    });
  });

  it("exposes the explicit provider refresh endpoint", async () => {
    const provider = new MockProfileProvider();
    const getProfile = vi.spyOn(provider, "getProfile");
    const app = createApp({
      provider,
      repository: new InMemoryProfileRepository(),
    });

    const response = await request(app)
      .post("/api/v1/profiles/refresh")
      .send({ url: "https://www.linkedin.com/in/alex-morgan/" })
      .expect(200);

    expect(getProfile).toHaveBeenCalledOnce();
    expect(response.body.meta).toMatchObject({
      cached: false,
      stale: false,
    });
  });
});
