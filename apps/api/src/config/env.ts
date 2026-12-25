import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  PORT: z.coerce.number().int().positive().default(5000),
  CLIENT_URL: z.string().url().default("http://localhost:5173"),
  MONGODB_URI: z
    .string()
    .default("mongodb://127.0.0.1:27017/linkedin_profile_viewer"),
  UPSTASH_REDIS_REST_URL: z.preprocess(
    (value) => (value === "" ? undefined : value),
    z.string().url().optional(),
  ),
  UPSTASH_REDIS_REST_TOKEN: z.preprocess(
    (value) => (value === "" ? undefined : value),
    z.string().min(1).optional(),
  ),
  PROFILE_PROVIDER: z.enum(["mock", "socialfetch"]).default("mock"),
  SOCIALFETCH_API_KEY: z.string().default(""),
  SOCIALFETCH_BASE_URL: z.string().url().default("https://api.socialfetch.dev"),
  SOCIALFETCH_TIMEOUT_MS: z.coerce.number().int().positive().default(10_000),
  PROFILE_CACHE_TTL_SECONDS: z.coerce.number().int().positive().default(604800),
});

export const env = envSchema
  .superRefine((value, context) => {
    if (
      value.PROFILE_PROVIDER === "socialfetch" &&
      !value.SOCIALFETCH_API_KEY.trim()
    ) {
      context.addIssue({
        code: "custom",
        path: ["SOCIALFETCH_API_KEY"],
        message:
          "SOCIALFETCH_API_KEY is required when PROFILE_PROVIDER=socialfetch",
      });
    }
    if (Boolean(value.UPSTASH_REDIS_REST_URL) !== Boolean(value.UPSTASH_REDIS_REST_TOKEN)) {
      context.addIssue({
        code: "custom",
        path: ["UPSTASH_REDIS_REST_URL"],
        message:
          "UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN must both be configured",
      });
    }
  })
  .parse({
    NODE_ENV: process.env.NODE_ENV,
    PORT: process.env.PORT,
    CLIENT_URL: process.env.CLIENT_URL,
    MONGODB_URI: process.env.MONGODB_URI,
    UPSTASH_REDIS_REST_URL: process.env.UPSTASH_REDIS_REST_URL,
    UPSTASH_REDIS_REST_TOKEN: process.env.UPSTASH_REDIS_REST_TOKEN,
    PROFILE_PROVIDER: process.env.PROFILE_PROVIDER,
    SOCIALFETCH_API_KEY: process.env.SOCIALFETCH_API_KEY,
    SOCIALFETCH_BASE_URL: process.env.SOCIALFETCH_BASE_URL,
    SOCIALFETCH_TIMEOUT_MS: process.env.SOCIALFETCH_TIMEOUT_MS,
    PROFILE_CACHE_TTL_SECONDS: process.env.PROFILE_CACHE_TTL_SECONDS,
  });
