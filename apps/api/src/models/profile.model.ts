import { Schema, model, type InferSchemaType } from "mongoose";
import type { ProfileSource } from "../types/profile.js";

const nullableTrimmedString = {
  type: String,
  default: null,
  trim: true,
};

const experienceSchema = new Schema(
  {
    title: nullableTrimmedString,
    company: nullableTrimmedString,
    location: nullableTrimmedString,
    startDate: nullableTrimmedString,
    endDate: nullableTrimmedString,
    description: nullableTrimmedString,
    current: { type: Boolean, default: false },
    companyLogo: nullableTrimmedString,
  },
  { _id: false },
);

const educationSchema = new Schema(
  {
    school: nullableTrimmedString,
    degree: nullableTrimmedString,
    fieldOfStudy: nullableTrimmedString,
    startDate: nullableTrimmedString,
    endDate: nullableTrimmedString,
    description: nullableTrimmedString,
  },
  { _id: false },
);

const profileSchema = new Schema(
  {
    linkedinUrl: {
      type: String,
      required: true,
      trim: true,
    },
    profileIdentifier: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    headline: nullableTrimmedString,
    profileImage: nullableTrimmedString,
    location: nullableTrimmedString,
    summary: nullableTrimmedString,
    currentCompany: nullableTrimmedString,
    companyLogo: nullableTrimmedString,
    experiences: {
      type: [experienceSchema],
      default: [],
    },
    educations: {
      type: [educationSchema],
      default: [],
    },
    skills: {
      type: [String],
      default: [],
    },
    source: {
      type: String,
      enum: ["mock", "socialfetch"] satisfies ProfileSource[],
      required: true,
    },
    fetchedAt: {
      type: Date,
      required: true,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

profileSchema.index({ profileIdentifier: 1 }, { unique: true });
profileSchema.index({ expiresAt: 1 });

export type ProfileDocument = InferSchemaType<typeof profileSchema>;

export const ProfileModel = model("Profile", profileSchema);
