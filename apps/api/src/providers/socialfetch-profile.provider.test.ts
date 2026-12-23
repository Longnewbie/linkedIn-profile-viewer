import { describe, expect, it, vi } from "vitest";
import { AppError } from "../middleware/error.middleware.js";
import { SocialFetchProfileProvider } from "./socialfetch-profile.provider.js";

describe("SocialFetchProfileProvider", () => {
  it("uses the documented endpoint, handle parameter, and API key header", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(
        JSON.stringify({ data: { lookupStatus: "found", profile: {} } }),
        {
          status: 200,
          headers: { "content-type": "application/json" },
        },
      ),
    );

    const provider = new SocialFetchProfileProvider({
      apiKey: "sfk_test",
      baseUrl: "https://api.socialfetch.dev",
      timeoutMs: 1000,
      fetchImplementation: fetchMock,
    });

    await provider.getProfile("https://www.linkedin.com/in/alex-morgan/");

    const [url, init] = fetchMock.mock.calls[0];

    expect(String(url)).toBe(
      "https://api.socialfetch.dev/v2/linkedin/profiles?handle=alex-morgan",
    );

    expect(init?.headers).toMatchObject({
      "x-api-key": "sfk_test",
      accept: "application/json",
    });
  });

  it("maps provider authentication failures to a backend auth error", async () => {
    const provider = new SocialFetchProfileProvider({
      apiKey: "invalid",
      baseUrl: "https://api.socialfetch.dev",
      timeoutMs: 1000,
      fetchImplementation: vi.fn<typeof fetch>().mockResolvedValue(
        new Response(JSON.stringify({ error: { code: "unauthorized" } }), {
          status: 401,
        }),
      ),
    });

    await expect(
      provider.getProfile("https://www.linkedin.com/in/alex-morgan/"),
    ).rejects.toMatchObject({
      statusCode: 502,
      code: "PROVIDER_AUTH_ERROR",
    } satisfies Partial<AppError>);
  });

  it("maps provider timeouts to gateway timeout", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockImplementation(
      (_input, init) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => {
            reject(new DOMException("Aborted", "AbortError"));
          });
        }),
    );

    const provider = new SocialFetchProfileProvider({
      apiKey: "sfk_test",
      baseUrl: "https://api.socialfetch.dev",
      timeoutMs: 5,
      fetchImplementation: fetchMock,
    });

    await expect(
      provider.getProfile("https://www.linkedin.com/in/alex-morgan/"),
    ).rejects.toMatchObject({
      statusCode: 504,
      code: "PROVIDER_TIMEOUT",
    } satisfies Partial<AppError>);
  });
});
