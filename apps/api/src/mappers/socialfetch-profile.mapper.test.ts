import { describe, expect, it } from "vitest";
import { mapSocialFetchProfile } from "./socialfetch-profile.mapper.js";

const foundResponse = {
  data: {
    lookupStatus: "found",
    profile: {
      handle: "alex-morgan",
      profileUrl: "https://www.linkedin.com/in/alex-morgan",
      fullName: "Alex Morgan",
      headline: "Software Engineer",
      summary: null,
      profilePictureUrl: null,
      location: "Ho Chi Minh City",
      geoFull: null,
      currentPositions: [
        {
          organizationName: "Example Company",
          organizationLogo: null,
        },
      ],
      positions: [
        {
          title: "Software Engineer",
          description: "Builds applications",
          location: "Vietnam",
          isCurrent: true,
          start: { year: 2024, month: 1, day: null },
          end: null,
          organizationName: "Example Company",
          organizationLogo: null,
        },
      ],
      education: [
        {
          schoolName: "Example University",
          degreeName: "Bachelor",
          fieldOfStudy: "Computer Science",
          description: null,
          start: { year: 2020, month: null, day: null },
          end: { year: 2024, month: null, day: null },
        },
      ],
      skills: [{ name: "TypeScript" }, { name: "Node.js" }],
    },
  },
};

describe("mapSocialFetchProfile", () => {
  it("maps the documented SocialFetch response into the application model", () => {
    const expiresAt = new Date("2026-12-23T00:00:00.000Z");
    const profile = mapSocialFetchProfile(
      foundResponse,
      "https://www.linkedin.com/in/alex-morgan/",
      expiresAt,
    );

    expect(profile.source).toBe("socialfetch");
    expect(profile.profileIdentifier).toBe("alex-morgan");
    expect(profile.name).toBe("Alex Morgan");
    expect(profile.currentCompany).toBe("Example Company");
    expect(profile.experiences[0].startDate).toBe("2024-01");
    expect(profile.educations[0].endDate).toBe("2024");
    expect(profile.skills).toEqual(["TypeScript", "Node.js"]);
  });

  it("maps not-found responses to a 404 application error", () => {
    expect(() =>
      mapSocialFetchProfile(
        { data: { lookupStatus: "not_found", profile: null } },
        "https://www.linkedin.com/in/missing-profile/",
        new Date(),
      ),
    ).toThrow(
      expect.objectContaining({ statusCode: 404, code: "PROFILE_NOT_FOUND" }),
    );
  });

  it("rejects malformed provider envelopes", () => {
    expect(() =>
      mapSocialFetchProfile(
        { unexpected: true },
        "https://www.linkedin.com/in/alex-morgan/",
        new Date(),
      ),
    ).toThrow(
      expect.objectContaining({
        statusCode: 502,
        code: "INVALID_PROVIDER_RESPONSE",
      }),
    );
  });
});
