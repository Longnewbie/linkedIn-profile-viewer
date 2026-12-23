import { z } from "zod";
import type { Profile } from "../types/profile.js";
import {
  extractLinkedInProfileIdentifier,
  normalizeLinkedInProfileUrl,
} from "../utils/linkedin-url.js";

const nullableString = z.string().nullable().optional();

const mockResponseSchema = z.object({
  fullName: z.string().min(1),
  headline: nullableString,
  profileImage: nullableString,
  location: nullableString,
  summary: nullableString,
  currentCompany: nullableString,
  companyLogo: nullableString,
  linkedinUrl: z.string().optional(),
  experiences: z
    .array(
      z.object({
        title: nullableString,
        company: nullableString,
        location: nullableString,
        startDate: nullableString,
        endDate: nullableString,
        description: nullableString,
        current: z.boolean().optional(),
        companyLogo: nullableString,
      }),
    )
    .nullish()
    .transform((items) => items ?? []),
  educations: z
    .array(
      z.object({
        school: nullableString,
        degree: nullableString,
        fieldOfStudy: nullableString,
        startDate: nullableString,
        endDate: nullableString,
        description: nullableString,
      }),
    )
    .nullish()
    .transform((items) => items ?? []),
  skills: z
    .array(z.string())
    .nullish()
    .transform((items) => items ?? []),
});

export function mapMockProfile(
  rawProfile: unknown,
  requestedUrl: string,
  expiresAt: Date,
): Profile {
  const parsed = mockResponseSchema.parse(rawProfile);
  const linkedinUrl = normalizeLinkedInProfileUrl(requestedUrl);
  const now = new Date();

  return {
    linkedinUrl,
    profileIdentifier: extractLinkedInProfileIdentifier(linkedinUrl),
    name: parsed.fullName,
    headline: parsed.headline ?? null,
    profileImage: parsed.profileImage ?? null,
    location: parsed.location ?? null,
    summary: parsed.summary ?? null,
    currentCompany: parsed.currentCompany ?? null,
    companyLogo: parsed.companyLogo ?? null,
    experiences: parsed.experiences.map((item) => ({
      title: item.title ?? null,
      company: item.company ?? null,
      location: item.location ?? null,
      startDate: item.startDate ?? null,
      endDate: item.endDate ?? null,
      description: item.description ?? null,
      current: item.current ?? false,
      companyLogo: item.companyLogo ?? null,
    })),
    educations: parsed.educations.map((item) => ({
      school: item.school ?? null,
      degree: item.degree ?? null,
      fieldOfStudy: item.fieldOfStudy ?? null,
      startDate: item.startDate ?? null,
      endDate: item.endDate ?? null,
      description: item.description ?? null,
    })),
    skills: parsed.skills,
    source: "mock",
    fetchedAt: now,
    expiresAt,
    createdAt: now,
    updatedAt: now,
  };
}
