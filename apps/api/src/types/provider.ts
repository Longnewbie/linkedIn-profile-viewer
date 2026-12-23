import type { ProfileSource } from "./profile.js";

export interface ProfileProvider {
  readonly source: ProfileSource;
  getProfile(profileUrl: string): Promise<unknown>;
}
