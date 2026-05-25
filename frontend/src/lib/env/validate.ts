/**
 * Validates that all required environment variables are present at startup.
 * Called from instrumentation.ts to fail fast on misconfiguration.
 */

interface EnvVar {
  name: string;
  required: boolean;
  description: string;
}

const REQUIRED_ENV_VARS: EnvVar[] = [
  { name: "DATABASE_URL", required: true, description: "PostgreSQL connection string" },
  { name: "NEXT_PUBLIC_SUPABASE_URL", required: true, description: "Supabase project URL" },
  { name: "NEXT_PUBLIC_SUPABASE_ANON_KEY", required: true, description: "Supabase anonymous key" },
  { name: "SUPABASE_SERVICE_ROLE_KEY", required: true, description: "Supabase service role key" },
  { name: "DEEPSEEK_API_KEY", required: false, description: "DeepSeek AI API key (primary model)" },
  { name: "ANTHROPIC_API_KEY", required: false, description: "Anthropic Claude API key (fallback)" },
  { name: "STRIPE_SECRET_KEY", required: false, description: "Stripe secret key for payments" },
  { name: "STRIPE_WEBHOOK_SECRET", required: false, description: "Stripe webhook signing secret" },
  { name: "RESEND_API_KEY", required: false, description: "Resend API key for email" },
];

export function validateEnv(): { valid: boolean; missing: string[]; warnings: string[] } {
  const missing: string[] = [];
  const warnings: string[] = [];

  for (const v of REQUIRED_ENV_VARS) {
    const value = process.env[v.name];

    if (!value || value.trim() === "") {
      if (v.required) {
        missing.push(`${v.name} — ${v.description}`);
      } else {
        warnings.push(`${v.name} is not set — ${v.description}`);
      }
    }
  }

  // Validate that at least one AI provider is configured
  if (!process.env.DEEPSEEK_API_KEY && !process.env.ANTHROPIC_API_KEY) {
    missing.push("At least one AI provider (DEEPSEEK_API_KEY or ANTHROPIC_API_KEY) must be configured");
  }

  if (missing.length > 0) {
    console.error("[Env Validation] MISSING REQUIRED ENV VARS:");
    for (const m of missing) {
      console.error(`  ✗ ${m}`);
    }
  }

  if (warnings.length > 0) {
    console.warn("[Env Validation] OPTIONAL ENV VARS MISSING (degraded functionality):");
    for (const w of warnings) {
      console.warn(`  ! ${w}`);
    }
  }

  return { valid: missing.length === 0, missing, warnings };
}
