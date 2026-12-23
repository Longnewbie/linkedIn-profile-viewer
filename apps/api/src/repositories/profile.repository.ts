import { ProfileModel, type ProfileDocument } from "../models/profile.model.js";
import type { Profile } from "../types/profile.js";

export class ProfileRepository {
  async findValidByIdentifier(
    profileIdentifier: string,
  ): Promise<Profile | null> {
    const profile = await ProfileModel.findOne({
      profileIdentifier: profileIdentifier.toLowerCase(),
      expiresAt: { $gt: new Date() },
    }).lean<ProfileDocument>();

    return profile ? this.toProfile(profile) : null;
  }

  async upsert(
    profile: Omit<Profile, "createdAt" | "updatedAt">,
  ): Promise<Profile> {
    const saved = await ProfileModel.findOneAndUpdate(
      { profileIdentifier: profile.profileIdentifier.toLowerCase() },
      { $set: profile },
      {
        returnDocument: "after",
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      },
    ).lean<ProfileDocument>();

    if (!saved) {
      throw new Error("Failed to save profile");
    }

    return this.toProfile(saved);
  }

  private toProfile(profile: ProfileDocument): Profile {
    return {
      linkedinUrl: profile.linkedinUrl,
      profileIdentifier: profile.profileIdentifier,
      name: profile.name,
      headline: profile.headline ?? null,
      profileImage: profile.profileImage ?? null,
      location: profile.location ?? null,
      summary: profile.summary ?? null,
      currentCompany: profile.currentCompany ?? null,
      companyLogo: profile.companyLogo ?? null,
      experiences: (profile.experiences ?? []).map((experience) => ({
        title: experience.title ?? null,
        company: experience.company ?? null,
        location: experience.location ?? null,
        startDate: experience.startDate ?? null,
        endDate: experience.endDate ?? null,
        description: experience.description ?? null,
        current: experience.current ?? false,
        companyLogo: experience.companyLogo ?? null,
      })),
      educations: (profile.educations ?? []).map((education) => ({
        school: education.school ?? null,
        degree: education.degree ?? null,
        fieldOfStudy: education.fieldOfStudy ?? null,
        startDate: education.startDate ?? null,
        endDate: education.endDate ?? null,
        description: education.description ?? null,
      })),
      skills: profile.skills ?? [],
      source: profile.source as Profile["source"],
      fetchedAt: profile.fetchedAt,
      expiresAt: profile.expiresAt,
      createdAt: profile.createdAt,
      updatedAt: profile.updatedAt,
    };
  }
}
