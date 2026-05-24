// =============================================================================
// API Route Handler — Wraps Next.js route handlers with error handling.
// =============================================================================

import { type NextRequest, NextResponse } from "next/server";
import { internalError, isAppError } from "@/lib/errors";
import { logger } from "@/lib/logger";

type Handler<TParams extends Record<string, string> = Record<string, string>> = (
  request: NextRequest,
  context: { params: Promise<TParams> },
) => Promise<NextResponse>;

export function withErrorHandler<TParams extends Record<string, string>>(
  handler: Handler<TParams>,
): (request: NextRequest, context: { params: Promise<TParams> }) => Promise<NextResponse> {
  return async (request, context) => {
    try {
      return await handler(request, context);
    } catch (error: unknown) {
      if (isAppError(error)) {
        return NextResponse.json(
          { error: error.toJSON() },
          { status: error.statusCode },
        );
      }

      logger.error("[API Error]", error);
      const generic = internalError();
      return NextResponse.json(
        { error: generic.toJSON() },
        { status: generic.statusCode },
      );
    }
  };
}
