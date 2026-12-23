import type { ProfileProvider } from "../types/provider.js";
import { extractLinkedInProfileIdentifier } from "../utils/linkedin-url.js";

export class MockProfileProvider implements ProfileProvider {
  readonly source = "mock" as const;

  async getProfile(profileUrl: string): Promise<unknown> {
    const identifier = extractLinkedInProfileIdentifier(profileUrl);

    return {
      fullName: "Alex Morgan",
      headline: "Software Engineer",
      profileImage: null,
      location: "Ho Chi Minh City, Vietnam",
      summary: "Example mock profile for local development.",
      currentCompany: "Example Company",
      companyLogo: null,
      linkedinUrl: `https://www.linkedin.com/in/${identifier}/`,
      experiences: [
        {
          title: "Software Engineer",
          company: "Example Company",
          location: "Ho Chi Minh City",
          startDate: "2024",
          endDate: null,
          description: "Developing web applications.",
          current: true,
          companyLogo: null,
        },
      ],
      educations: [
        {
          school: "Example University",
          degree: "Bachelor",
          fieldOfStudy: "Computer Science",
          startDate: "2020",
          endDate: "2024",
          description: null,
        },
      ],
      skills: ["TypeScript", "React", "Node.js"],
    };
  }
}
