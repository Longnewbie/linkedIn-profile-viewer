import { z } from "zod";
import { Redis } from "@upstash/redis";
import type { Profile } from "../types/profile.js";

const nullableString = z.string().nullable();

const profileCacheSchema = z.object({
  linkedinUrl: z.string(),
  profileIdentifier: z.string(),
  name: z.string(),
  headline: nullableString,
  profileImage: nullableString,
  location: nullableString,
  summary: nullableString,
  currentCompany: nullableString,
  companyLogo: nullableString,
  experiences: z.array(
    z.object({
      title: nullableString,
      company: nullableString,
      location: nullableString,
      startDate: nullableString,
      endDate: nullableString,
      description: nullableString,
      current: z.boolean(),
      companyLogo: nullableString,
    }),
  ),
  educations: z.array(
    z.object({
      school: nullableString,
      degree: nullableString,
      fieldOfStudy: nullableString,
      startDate: nullableString,
      endDate: nullableString,
      description: nullableString,
    }),
  ),
  skills: z.array(z.string()),
  source: z.enum(["mock", "socialfetch"]),
  fetchedAt: z.coerce.date(),
  expiresAt: z.coerce.date(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
});

export interface ProfileCache {
  get(
    source: Profile["source"],
    identifier: string,
  ): Promise<Profile | null>;
  set(profile: Profile): Promise<void>;
}

interface RedisClient {
  get<T>(key: string): Promise<T | null>;
  set(key: string, value: unknown, options: { ex: number }): Promise<unknown>;
  del(key: string): Promise<unknown>;
}

export class UpstashProfileCache implements ProfileCache {
  constructor(private readonly redis: RedisClient) {}

  async get(
    source: Profile["source"],
    identifier: string,
  ): Promise<Profile | null> {
    const key = this.getKey(source, identifier);
    const value = await this.redis.get<unknown>(key);

    if (value === null) {
      return null;
    }

    const parsed = z
      .object({ profile: profileCacheSchema, stale: z.boolean() })
      .safeParse(value);
    if (!parsed.success) {
      await this.redis.del(key);
      return null;
    }

    if (parsed.data.stale || parsed.data.profile.expiresAt <= new Date()) {
      await this.redis.del(key);
      return null;
    }

    return parsed.data.profile;
  }

  async set(profile: Profile): Promise<void> {
    const ttlSeconds = Math.ceil(
      (profile.expiresAt.getTime() - Date.now()) / 1000,
    );
    if (ttlSeconds <= 0) {
      return;
    }

    await this.redis.set(
      this.getKey(profile.source, profile.profileIdentifier),
      { profile, stale: false },
      { ex: ttlSeconds },
    );
  }

  private getKey(source: Profile["source"], identifier: string): string {
    return `linkedin-profile:${source}:${identifier.toLowerCase()}`;
  }
}

export function createProfileCache(
  url?: string,
  token?: string,
): ProfileCache | undefined {
  if (!url || !token) {
    return undefined;
  }

  return new UpstashProfileCache(new Redis({ url, token }));
}
