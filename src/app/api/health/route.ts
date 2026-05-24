import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { sql } from "drizzle-orm";

export async function GET() {
  const checks: Record<string, { status: "ok" | "error"; latencyMs?: number; message?: string }> = {};

  // Database connectivity
  const dbStart = Date.now();
  try {
    await db.execute(sql`SELECT 1`);
    checks.database = { status: "ok", latencyMs: Date.now() - dbStart };
  } catch (err) {
    checks.database = {
      status: "error",
      message: err instanceof Error ? err.message : "Database connection failed",
    };
  }

  // AI provider check (key presence only, no API call)
  if (process.env.DEEPSEEK_API_KEY) {
    checks.deepseek = { status: "ok" };
  } else {
    checks.deepseek = { status: "error", message: "DEEPSEEK_API_KEY not configured" };
  }
  if (process.env.ANTHROPIC_API_KEY) {
    checks.claude = { status: "ok" };
  } else {
    checks.claude = { status: "error", message: "ANTHROPIC_API_KEY not configured" };
  }

  // Stripe check
  if (process.env.STRIPE_SECRET_KEY) {
    checks.stripe = { status: "ok" };
  } else {
    checks.stripe = { status: "error", message: "STRIPE_SECRET_KEY not configured" };
  }

  // Email check
  if (process.env.RESEND_API_KEY) {
    checks.email = { status: "ok" };
  } else {
    checks.email = { status: "error", message: "RESEND_API_KEY not configured (emails disabled)" };
  }

  const healthy = Object.values(checks).every((c) => c.status === "ok");

  return NextResponse.json(
    {
      status: healthy ? "healthy" : "degraded",
      timestamp: new Date().toISOString(),
      checks,
    },
    { status: healthy ? 200 : 503 },
  );
}
