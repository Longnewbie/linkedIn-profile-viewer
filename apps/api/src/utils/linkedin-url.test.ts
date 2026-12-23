import { describe, expect, it } from "vitest";
import { ZodError } from "zod";
import {
  extractLinkedInProfileIdentifier,
  normalizeLinkedInProfileUrl,
} from "./linkedin-url.js";

describe("LinkedIn URL utilities", () => {
  it.each([
    "https://www.linkedin.com/in/alex-morgan/",
    "https://linkedin.com/in/alex-morgan",
    "https://www.linkedin.com/in/alex-morgan?trk=profile",
  ])("normalizes a valid profile URL: %s", (url) => {
    expect(normalizeLinkedInProfileUrl(url)).toBe(
      "https://www.linkedin.com/in/alex-morgan/",
    );
  });

  it("extracts and decodes the profile identifier", () => {
    expect(
      extractLinkedInProfileIdentifier(
        "https://linkedin.com/in/nguyen%20gia-hung/",
      ),
    ).toBe("nguyen gia-hung");
  });

  it.each([
    "http://www.linkedin.com/in/alex-morgan/",
    "https://linkedin.com.evil.example/in/alex-morgan/",
    "https://example.com/in/alex-morgan/",
    "https://www.linkedin.com/company/alex-morgan/",
    "https://www.linkedin.com/in/",
  ])("rejects an invalid profile URL: %s", (url) => {
    expect(() => normalizeLinkedInProfileUrl(url)).toThrow(ZodError);
  });
});
