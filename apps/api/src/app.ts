import cors from "cors";
import express from "express";
import { env } from "./config/env.js";
import {
  createProfileController,
  createProfileRefreshController,
} from "./controllers/profile.controller.js";
import {
  errorHandler,
  notFoundHandler,
} from "./middleware/error.middleware.js";
import { createRateLimiter } from "./middleware/rate-limit.middleware.js";
import { MockProfileProvider } from "./providers/mock-profile.provider.js";
import { SocialFetchProfileProvider } from "./providers/socialfetch-profile.provider.js";
import { createProfileRouter } from "./routes/profile.routes.js";
import { ProfileService } from "./services/profile.service.js";
import { ProfileRepository } from "./repositories/profile.repository.js";
import { createProfileCache } from "./config/profile-cache.js";

export interface AppDependencies {
  provider?: ConstructorParameters<typeof ProfileService>[0];
  repository?: ConstructorParameters<typeof ProfileService>[1];
  cache?: ConstructorParameters<typeof ProfileService>[2];
}

export function createApp(dependencies: AppDependencies = {}) {
  const app = express();

  app.disable("x-powered-by");
  app.use(cors({ origin: env.CLIENT_URL }));
  app.use(express.json({ limit: "16kb" }));
  app.use(createRateLimiter());

  app.get("/health", (_request, response) => {
    response.status(200).json({
      success: true,
      data: {
        status: "ok",
        service: "linkedin-profile-viewer-api",
        timestamp: new Date().toISOString(),
      },
    });
  });

  const provider =
    dependencies.provider ??
    (env.PROFILE_PROVIDER === "socialfetch"
      ? new SocialFetchProfileProvider({
          apiKey: env.SOCIALFETCH_API_KEY,
          baseUrl: env.SOCIALFETCH_BASE_URL,
          timeoutMs: env.SOCIALFETCH_TIMEOUT_MS,
        })
      : new MockProfileProvider());

  const repository = dependencies.repository ?? new ProfileRepository();
  const cache =
    dependencies.cache ??
    createProfileCache(
      env.UPSTASH_REDIS_REST_URL,
      env.UPSTASH_REDIS_REST_TOKEN,
      env.PROFILE_CACHE_TTL_SECONDS,
    );

  const profileService = new ProfileService(provider, repository, cache);

  const profileController = createProfileController(profileService);

  const profileRefreshController = createProfileRefreshController(profileService);

  app.use(
    "/api/v1",
    createProfileRouter(profileController, profileRefreshController),
  );

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
