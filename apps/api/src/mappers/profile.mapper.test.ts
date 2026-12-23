import { describe, expect, it } from "vitest";
import { mapMockProfile } from "./profile.mapper.js";

describe("mapMockProfile", () => {
  it("maps mock fields and applies fallback values", () => {
    const expiresAt = new Date("2026-12-23T00:00:00.000Z");
    const profile = mapMockProfile(
      {
        fullName: "Mock Person",
        headline: null,
        profileImage: null,
        location: null,
        summary: null,
        currentCompany: null,
        companyLogo: null,
        experiences: null,
        educations: null,
        skills: null,
      },
      "https://www.linkedin.com/in/mock-person/",
      expiresAt,
    );

    expect(profile.profileIdentifier).toBe("mock-person");
    expect(profile.source).toBe("mock");
    expect(profile.experiences).toEqual([]);
    expect(profile.educations).toEqual([]);
    expect(profile.skills).toEqual([]);
  });

  it("rejects malformed provider data", () => {
    expect(() =>
      mapMockProfile(
        { headline: null },
        "https://www.linkedin.com/in/mock-person/",
        new Date(),
      ),
    ).toThrow();
  });
});
