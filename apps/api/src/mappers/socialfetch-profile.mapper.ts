import { z } from "zod";
import type { Profile } from "../types/profile.js";
import { normalizeLinkedInProfileUrl } from "../utils/linkedin-url.js";
import { AppError } from "../middleware/error.middleware.js";

const nullableString = z.string().nullable().optional();

const dateSchema = z
  .object({
    year: z.number().nullable().optional(),
    month: z.number().nullable().optional(),
    day: z.number().nullable().optional(),
  })
  .nullable()
  .optional();

function formatDate(date: z.infer<typeof dateSchema>): string | null {
  if (!date?.year) {
    return null;
  }
  if (!date.month) {
    return String(date.year);
  }
  if (!date.day) {
    return `${date.year}-${String(date.month).padStart(2, "0")}`;
  }
  return `${date.year}-${String(date.month).padStart(2, "0")}-${String(date.day).padStart(2, "0")}`;
}

const socialFetchResponseSchema = z.object({
  data: z.object({
    lookupStatus: z
      .enum(["found", "not_found", "private"])
      .default("not_found"),
    profile: z
      .object({
        handle: z.string().optional(),
        profileUrl: z.string().optional(),
        fullName: z.string().optional(),
        headline: nullableString,
        summary: nullableString,
        profilePictureUrl: nullableString,
        location: nullableString,
        geoFull: nullableString,
        positions: z
          .array(
            z.object({
              title: nullableString,
              description: nullableString,
              location: nullableString,
              isCurrent: z.boolean().optional(),
              start: dateSchema,
              end: dateSchema,
              organizationName: nullableString,
              organizationLogo: nullableString,
            }),
          )
          .optional(),
        currentPositions: z
          .array(
            z.object({
              organizationName: nullableString,
              organizationLogo: nullableString,
            }),
          )
          .optional(),
        education: z
          .array(
            z.object({
              schoolName: nullableString,
              degreeName: nullableString,
              fieldOfStudy: nullableString,
              description: nullableString,
              start: dateSchema,
              end: dateSchema,
            }),
          )
          .optional(),
        skills: z
          .array(
            z.object({
              name: z.string(),
            }),
          )
          .optional(),
      })
      .nullable()
      .optional(),
  }),
});

export function mapSocialFetchProfile(
  rawProfile: unknown,
  requestedUrl: string,
  expiresAt: Date,
): Profile {
  const parsed = socialFetchResponseSchema.safeParse(rawProfile);
  if (!parsed.success) {
    throw new AppError(
      502,
      "INVALID_PROVIDER_RESPONSE",
      "SocialFetch returned invalid profile data",
    );
  }

  if (parsed.data.data.lookupStatus !== "found" || !parsed.data.data.profile) {
    throw new AppError(
      404,
      "PROFILE_NOT_FOUND",
      "LinkedIn profile was not found",
    );
  }

  const profile = parsed.data.data.profile;
  const linkedinUrl = normalizeLinkedInProfileUrl(requestedUrl);
  const handle =
    profile.handle ??
    profile.profileUrl?.split("/in/")[1]?.replace(/\/$/, "") ??
    "";
  const now = new Date();
  const currentPosition = profile.currentPositions?.[0];

  return {
    linkedinUrl,
    profileIdentifier: handle,
    name: profile.fullName?.trim() || "Not provided",
    headline: profile.headline ?? null,
    profileImage: profile.profilePictureUrl ?? null,
    location: profile.location ?? profile.geoFull ?? null,
    summary: profile.summary ?? null,
    currentCompany: currentPosition?.organizationName ?? null,
    companyLogo: currentPosition?.organizationLogo ?? null,
    experiences: (profile.positions ?? []).map((position) => ({
      title: position.title ?? null,
      company: position.organizationName ?? null,
      location: position.location ?? null,
      startDate: formatDate(position.start),
      endDate: formatDate(position.end),
      description: position.description ?? null,
      current: position.isCurrent ?? false,
      companyLogo: position.organizationLogo ?? null,
    })),
    educations: (profile.education ?? []).map((education) => ({
      school: education.schoolName ?? null,
      degree: education.degreeName ?? null,
      fieldOfStudy: education.fieldOfStudy ?? null,
      startDate: formatDate(education.start),
      endDate: formatDate(education.end),
      description: education.description ?? null,
    })),
    skills: (profile.skills ?? []).map((skill) => skill.name).filter(Boolean),
    source: "socialfetch",
    fetchedAt: now,
    expiresAt,
    createdAt: now,
    updatedAt: now,
  };
}
