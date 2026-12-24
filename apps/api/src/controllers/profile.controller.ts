import type { RequestHandler } from "express";
import { z } from "zod";
import type { ProfileService } from "../services/profile.service.js";

const profileRequestSchema = z.object({
  url: z.string().trim().min(1).max(2048),
});

export function createProfileController(
  profileService: ProfileService,
): RequestHandler {
  return createProfileHandler(profileService, false);
}

export function createProfileRefreshController(
  profileService: ProfileService,
): RequestHandler {
  return createProfileHandler(profileService, true);
}

function createProfileHandler(
  profileService: ProfileService,
  forceRefresh: boolean,
): RequestHandler {
  return async (request, response, next) => {
    try {
      const { url } = profileRequestSchema.parse(request.body);
      const result = forceRefresh
        ? await profileService.refreshProfile(url)
        : await profileService.getProfile(url);
      const profile = result.profile;

      response.status(200).json({
        success: true,
        data: {
          id: profile.profileIdentifier,
          linkedinUrl: profile.linkedinUrl,
          name: profile.name,
          headline: profile.headline,
          profileImage: profile.profileImage,
          location: profile.location,
          summary: profile.summary,
          currentCompany: profile.currentCompany,
          companyLogo: profile.companyLogo,
          experiences: profile.experiences,
          educations: profile.educations,
          skills: profile.skills,
        },
        meta: {
          source: profile.source,
          cached: result.cached,
          stale: result.stale,
          fetchedAt: profile.fetchedAt.toISOString(),
        },
      });
    } catch (error) {
      next(error);
    }
  };
}
