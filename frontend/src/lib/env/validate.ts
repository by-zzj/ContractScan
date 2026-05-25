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
  {
    name: "NEXT_PUBLIC_API_URL",
    required: false,
    description: "Spring Boot backend base URL (default: '' = same-origin proxy)",
  },
  {
    name: "DEEPSEEK_API_KEY",
    required: false,
    description: "DeepSeek AI API key (primary model)",
  },
  {
    name: "ANTHROPIC_API_KEY",
    required: false,
    description: "Anthropic Claude API key (fallback)",
  },
  {
    name: "STRIPE_SECRET_KEY",
    required: false,
    description: "Stripe secret key for payments",
  },
  {
    name: "STRIPE_WEBHOOK_SECRET",
    required: false,
    description: "Stripe webhook signing secret",
  },
  {
    name: "RESEND_API_KEY",
    required: false,
    description: "Resend API key for email",
  },
];

export function validateEnv(): {
  valid: boolean;
  missing: string[];
  warnings: string[];
} {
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
    missing.push(
      "At least one AI provider (DEEPSEEK_API_KEY or ANTHROPIC_API_KEY) must be configured",
    );
  }

  if (missing.length > 0) {
    console.error("[Env Validation] MISSING REQUIRED ENV VARS:");
    for (const m of missing) {
      console.error(`  x ${m}`);
    }
  }

  if (warnings.length > 0) {
    console.warn(
      "[Env Validation] OPTIONAL ENV VARS MISSING (degraded functionality):",
    );
    for (const w of warnings) {
      console.warn(`  ! ${w}`);
    }
  }

  return { valid: missing.length === 0, missing, warnings };
}
