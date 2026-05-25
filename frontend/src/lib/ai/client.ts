// =============================================================================
// AI Client — Provider abstraction with primary + fallback models.
// =============================================================================

import type { AiModel, AiAnalysisInput, AiAnalysisOutput } from "@/types/ai";
import { AI_TIMEOUT_MS } from "@/lib/constants";

interface AiProvider {
  analyze(input: AiAnalysisInput): Promise<AiAnalysisOutput>;
}

// ---------------------------------------------------------------------------
// DeepSeek Provider
// ---------------------------------------------------------------------------

function buildDeepSeekPrompt(input: AiAnalysisInput): string {
  return `你是一位资深合同律师。请分析以下合同条款的风险。

合同名称: ${input.contractName}
条款文本: """${input.clauseText}"""

请以 JSON 格式返回分析结果（不要包含任何其他文本）:
{
  "riskLevel": "high" | "medium" | "low" | "info",
  "riskScore": 0-100,
  "category": "indemnification" | "limitation_of_liability" | "termination" | "confidentiality" | "payment_terms" | "intellectual_property" | "non_compete" | "governing_law" | "force_majeure" | "data_privacy" | "warranty" | "dispute_resolution" | "other",
  "explanation": "风险解释（中文）",
  "suggestion": "修改建议（中文）",
  "suggestedLanguage": "建议的替代条款文本，如果无需修改则为 null"
}`;
}

const deepSeekProvider: AiProvider = {
  async analyze(input: AiAnalysisInput): Promise<AiAnalysisOutput> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), AI_TIMEOUT_MS);

    const apiBase = process.env.DEEPSEEK_API_BASE_URL || "https://api.deepseek.com/v1";
    const response = await fetch(`${apiBase}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.DEEPSEEK_API_KEY}`,
      },
      body: JSON.stringify({
        model: "deepseek-chat",
        messages: [
          { role: "system", content: "你是一位资深合同律师。请始终以 JSON 格式返回分析结果。" },
          { role: "user", content: buildDeepSeekPrompt(input) },
        ],
        temperature: 0.3,
        max_tokens: 2000,
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      clearTimeout(timeout);
      throw new Error(`DeepSeek API error: ${response.status} ${response.statusText}`);
    }

    const data = (await response.json()) as {
      choices: Array<{ message: { content: string } }>;
    };
    clearTimeout(timeout);

    const raw = data.choices[0]?.message?.content ?? "";
    return parseAiResponse(raw);
  },
};

// ---------------------------------------------------------------------------
// Claude Provider (Fallback)
// ---------------------------------------------------------------------------

function buildClaudePrompt(input: AiAnalysisInput): string {
  return `You are a senior contract attorney. Analyze the following contract clause for legal risks.

Contract: ${input.contractName}
Clause: """${input.clauseText}"""

Return ONLY a JSON object (no other text):
{
  "riskLevel": "high" | "medium" | "low" | "info",
  "riskScore": 0-100,
  "category": "indemnification" | "limitation_of_liability" | "termination" | "confidentiality" | "payment_terms" | "intellectual_property" | "non_compete" | "governing_law" | "force_majeure" | "data_privacy" | "warranty" | "dispute_resolution" | "other",
  "explanation": "Explanation of the risk",
  "suggestion": "Suggested action",
  "suggestedLanguage": "Alternative clause text or null"
}`;
}

const claudeProvider: AiProvider = {
  async analyze(input: AiAnalysisInput): Promise<AiAnalysisOutput> {
    const Anthropic = (await import("@anthropic-ai/sdk")).default;
    const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), AI_TIMEOUT_MS);

    let msg;
    try {
      msg = await client.messages.create({
        model: "claude-haiku-4-5-20251001",
        max_tokens: 2000,
        temperature: 0.3,
        system: "You are a senior contract attorney. Always respond with JSON only.",
        messages: [{ role: "user", content: buildClaudePrompt(input) }],
      });
    } finally {
      clearTimeout(timeout);
    }

    const raw =
      msg.content[0]?.type === "text" ? msg.content[0].text : "";

    return parseAiResponse(raw);
  },
};

// ---------------------------------------------------------------------------
// Response Parser
// ---------------------------------------------------------------------------

const VALID_RISK_LEVELS = new Set<string>(["high", "medium", "low", "info"]);
const VALID_CATEGORIES = new Set<string>([
  "indemnification", "limitation_of_liability", "termination",
  "confidentiality", "payment_terms", "intellectual_property",
  "non_compete", "governing_law", "force_majeure",
  "data_privacy", "warranty", "dispute_resolution", "other",
]);

function parseAiResponse(raw: string): AiAnalysisOutput {
  let json = raw.trim();

  const codeBlockMatch = json.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (codeBlockMatch) {
    json = codeBlockMatch[1].trim();
  }

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(json) as Record<string, unknown>;
  } catch {
    return {
      riskLevel: "info",
      riskScore: 0,
      category: "other",
      explanation: `AI 返回了无法解析的响应`,
      suggestion: "请人工审查该条款",
      suggestedLanguage: null,
    };
  }

  const rawLevel = String(parsed.riskLevel ?? "").toLowerCase();
  const riskLevel = (
    VALID_RISK_LEVELS.has(rawLevel) ? rawLevel : "info"
  ) as AiAnalysisOutput["riskLevel"];

  const riskScore = typeof parsed.riskScore === "number"
    ? Math.round(Math.min(100, Math.max(0, parsed.riskScore)))
    : typeof parsed.riskScore === "string"
      ? Math.round(Math.min(100, Math.max(0, Number(parsed.riskScore) || 0)))
      : 0;

  const rawCategory = String(parsed.category ?? "").toLowerCase();
  const category = (
    VALID_CATEGORIES.has(rawCategory) ? rawCategory : "other"
  ) as AiAnalysisOutput["category"];

  return {
    riskLevel,
    riskScore,
    category,
    explanation: String(parsed.explanation || "无法分析该条款"),
    suggestion: String(parsed.suggestion || "请人工审查该条款"),
    suggestedLanguage: typeof parsed.suggestedLanguage === "string"
      ? parsed.suggestedLanguage
      : null,
  };
}

// ---------------------------------------------------------------------------
// Provider Router
// ---------------------------------------------------------------------------

const providers: Record<AiModel, AiProvider> = {
  "deepseek-v4-flash": deepSeekProvider,
  "claude-haiku-4-5": claudeProvider,
};

const FALLBACK_ORDER: AiModel[] = ["deepseek-v4-flash", "claude-haiku-4-5"];

export async function analyzeWithFallback(
  input: AiAnalysisInput,
): Promise<{ result: AiAnalysisOutput; modelUsed: AiModel }> {
  let lastError: Error | null = null;

  for (const model of FALLBACK_ORDER) {
    try {
      const provider = providers[model];
      const result = await provider.analyze({ ...input, model });
      return { result, modelUsed: model };
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
    }
  }

  throw lastError ?? new Error("All AI providers failed");
}
