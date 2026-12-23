import type { ProfileProvider } from "../types/provider.js";
import { extractLinkedInProfileIdentifier } from "../utils/linkedin-url.js";
import { AppError } from "../middleware/error.middleware.js";

interface SocialFetchProfileProviderOptions {
  apiKey: string;
  baseUrl: string;
  timeoutMs: number;
  fetchImplementation?: typeof fetch;
}

export class SocialFetchProfileProvider implements ProfileProvider {
  readonly source = "socialfetch" as const;

  constructor(private readonly options: SocialFetchProfileProviderOptions) {}

  async getProfile(profileUrl: string): Promise<unknown> {
    const handle = extractLinkedInProfileIdentifier(profileUrl);
    const url = new URL("/v2/linkedin/profiles", this.options.baseUrl);
    url.searchParams.set("handle", handle);

    const fetchImplementation = this.options.fetchImplementation ?? fetch;
    const controller = new AbortController();
    const timeout = setTimeout(
      () => controller.abort(),
      this.options.timeoutMs,
    );

    let response: Response;
    try {
      response = await fetchImplementation(url.toString(), {
        method: "GET",
        headers: {
          "x-api-key": this.options.apiKey,
          accept: "application/json",
        },
        signal: controller.signal,
      });
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") {
        throw new AppError(
          504,
          "PROVIDER_TIMEOUT",
          "SocialFetch request timed out",
        );
      }
      throw new AppError(
        503,
        "PROVIDER_UNAVAILABLE",
        "SocialFetch is unavailable",
      );
    } finally {
      clearTimeout(timeout);
    }

    let body: unknown;
    try {
      body = await response.json();
    } catch {
      throw new AppError(
        502,
        "INVALID_PROVIDER_RESPONSE",
        "SocialFetch returned invalid data",
      );
    }

    if (response.status === 400) {
      throw new AppError(
        400,
        "INVALID_PROVIDER_REQUEST",
        "LinkedIn profile request is invalid",
      );
    }

    if (response.status === 401 || response.status === 403) {
      throw new AppError(
        502,
        "PROVIDER_AUTH_ERROR",
        "SocialFetch rejected the API key",
      );
    }

    if (response.status === 429) {
      throw new AppError(
        429,
        "PROVIDER_RATE_LIMITED",
        "SocialFetch rate limit exceeded",
      );
    }

    if (response.status >= 500) {
      throw new AppError(
        503,
        "PROVIDER_UNAVAILABLE",
        "SocialFetch is unavailable",
      );
    }

    if (!response.ok) {
      throw new AppError(502, "PROVIDER_ERROR", "SocialFetch request failed");
    }

    return body;
  }
}
