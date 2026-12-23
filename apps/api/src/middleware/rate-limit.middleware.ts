import type { RequestHandler } from "express";

export function createRateLimiter(
  maxRequests = 30,
  windowMs = 60_000,
): RequestHandler {
  const requests = new Map<string, { count: number; resetAt: number }>();

  return (request, response, next) => {
    const key = request.ip ?? "unknown";
    const now = Date.now();
    const current = requests.get(key);

    if (!current || current.resetAt <= now) {
      requests.set(key, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }

    if (current.count >= maxRequests) {
      response.setHeader(
        "Retry-After",
        Math.ceil((current.resetAt - now) / 1000),
      );
      response.status(429).json({
        success: false,
        error: { code: "RATE_LIMITED", message: "Too many requests" },
      });
      return;
    }

    current.count += 1;
    next();
  };
}
