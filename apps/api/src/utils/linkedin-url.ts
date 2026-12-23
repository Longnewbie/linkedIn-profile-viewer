import { z } from "zod";

const profileUrlSchema = z
  .string()
  .trim()
  .min(1)
  .max(2048)
  .refine((value) => {
    try {
      const url = new URL(value);
      return (
        url.protocol === "https:" &&
        (url.hostname === "linkedin.com" ||
          url.hostname === "www.linkedin.com") &&
        /^\/in\/[^/?#]+\/?$/.test(url.pathname)
      );
    } catch {
      return false;
    }
  }, "URL must be a valid LinkedIn profile URL");

export function normalizeLinkedInProfileUrl(value: string): string {
  const parsed = profileUrlSchema.parse(value);
  const url = new URL(parsed);
  const segments = url.pathname.split("/").filter(Boolean);
  const identifier = decodeURIComponent(segments[1]);
  return `https://www.linkedin.com/in/${encodeURIComponent(identifier)}/`;
}

export function extractLinkedInProfileIdentifier(value: string): string {
  const normalizedUrl = normalizeLinkedInProfileUrl(value);
  const segments = new URL(normalizedUrl).pathname.split("/").filter(Boolean);
  return decodeURIComponent(segments[1]);
}
