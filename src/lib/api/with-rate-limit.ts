import { type NextRequest, NextResponse } from "next/server";
import { checkRateLimit, rateLimiterHeaders as inMemoryHeaders } from "./rate-limiter";
import { checkRateLimitDb, rateLimiterHeaders as dbHeaders } from "./rate-limiter-db";

type Handler<TParams extends Record<string, string> = Record<string, string>> = (
  request: NextRequest,
  context: { params: Promise<TParams> },
) => Promise<NextResponse>;

export function withRateLimit<TParams extends Record<string, string>>(
  handler: Handler<TParams>,
  limit = 60,
  windowSeconds = 60,
): Handler<TParams> {
  return async (request, context) => {
    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      "127.0.0.1";

    // Use DB-backed rate limiter in production (shared state across instances)
    const isProduction = process.env.NODE_ENV === "production";
    const result = isProduction
      ? await checkRateLimitDb(ip, { limit, windowSeconds })
      : checkRateLimit(ip, { limit, windowSeconds });

    const headers = isProduction ? dbHeaders(result) : inMemoryHeaders(result);

    if (!result.allowed) {
      return NextResponse.json(
        {
          error: {
            code: "rate_limit_exceeded",
            message: "请求过于频繁，请稍后再试",
          },
        },
        {
          status: 429,
          headers,
        },
      );
    }

    const response = await handler(request, context);
    for (const [key, value] of Object.entries(headers)) {
      response.headers.set(key, value);
    }
    return response;
  };
}
