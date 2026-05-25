// ---------------------------------------------------------------------------
// Risk Markup Parser — parses [RISK-HL], [RISK-NOTE] in AI analysis output
// ---------------------------------------------------------------------------

import type { RiskLevel } from "@/types/domain";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface TextSegment {
  type: "plain" | "highlight";
  text: string;
  riskLevel?: RiskLevel;
}

export interface ParsedClauseText {
  segments: TextSegment[];
  highlightedWords: string[];
  riskWordMap: Map<string, RiskLevel>;
}

export interface RiskAnnotation {
  level: RiskLevel;
  riskDescription: string;
  consequence: string;
  action: string;
}

export interface BatchInconsistency {
  type: "same_category_diff_level" | "same_word_diff_level" | "missing_risk_word";
  severity: "high" | "medium" | "low";
  description: string;
  relatedClauseIds: string[];
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const VALID_RISK_LEVELS: readonly string[] = ["high", "medium", "low", "info"];

const RISK_HL_RE = /\[RISK-HL\]([\s\S]*?)\[\/RISK-HL\]/g;

const RISK_NOTE_RE =
  /\[RISK-NOTE:\s*(high|medium|low|info)\s*·\s*([^·]+?)\s*·\s*([^·]+?)\s*·\s*([^\]]*?)\]/g;

// ---------------------------------------------------------------------------
// parseInnerRiskText
// ---------------------------------------------------------------------------

function parseInnerRiskText(inner: string): { word: string; level?: RiskLevel } {
  const colonIdx = inner.lastIndexOf(":");
  if (colonIdx > 0) {
    const level = inner.slice(colonIdx + 1).trim().toLowerCase();
    if ((VALID_RISK_LEVELS as readonly string[]).includes(level)) {
      return { word: inner.slice(0, colonIdx).trim(), level: level as RiskLevel };
    }
  }
  return { word: inner.trim() };
}

// ---------------------------------------------------------------------------
// parseClauseText — extract [RISK-HL]...[/RISK-HL] segments from clause text
// ---------------------------------------------------------------------------

export function parseClauseText(rawText: string): ParsedClauseText {
  const segments: TextSegment[] = [];
  const highlightedWords: string[] = [];
  const riskWordMap = new Map<string, RiskLevel>();

  let lastIndex = 0;
  let match: RegExpExecArray | null;
  RISK_HL_RE.lastIndex = 0;

  while ((match = RISK_HL_RE.exec(rawText)) !== null) {
    if (match.index > lastIndex) {
      segments.push({
        type: "plain",
        text: rawText.slice(lastIndex, match.index),
      });
    }

    const parsed = parseInnerRiskText(match[1]);
    segments.push({
      type: "highlight",
      text: parsed.word,
      riskLevel: parsed.level,
    });

    highlightedWords.push(parsed.word);
    if (parsed.level) {
      riskWordMap.set(parsed.word, parsed.level);
    }

    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < rawText.length) {
    segments.push({ type: "plain", text: rawText.slice(lastIndex) });
  }

  return { segments, highlightedWords, riskWordMap };
}

// ---------------------------------------------------------------------------
// parseRiskNotes — extract [RISK-NOTE: level·desc·consequence·action] from text
// ---------------------------------------------------------------------------

export function parseRiskNotes(text: string): RiskAnnotation[] {
  const results: RiskAnnotation[] = [];
  let match: RegExpExecArray | null;
  RISK_NOTE_RE.lastIndex = 0;

  while ((match = RISK_NOTE_RE.exec(text)) !== null) {
    results.push({
      level: match[1] as RiskLevel,
      riskDescription: match[2].trim(),
      consequence: match[3].trim(),
      action: match[4].trim(),
    });
  }

  return results;
}

// ---------------------------------------------------------------------------
// checkBatchConsistency — detect annotation inconsistencies across clauses
// ---------------------------------------------------------------------------

interface ClauseSnapshot {
  id: string;
  clauseText: string;
  riskLevel: RiskLevel;
  category: string;
  pageNumber: number | null;
}

export function checkBatchConsistency(clauses: ClauseSnapshot[]): BatchInconsistency[] {
  const results: BatchInconsistency[] = [];

  // 1. Same category, different risk levels
  const categoryGroups = new Map<string, ClauseSnapshot[]>();
  for (const c of clauses) {
    const list = categoryGroups.get(c.category) ?? [];
    list.push(c);
    categoryGroups.set(c.category, list);
  }

  for (const [, group] of categoryGroups) {
    if (group.length < 2) continue;
    const levels = new Set(group.map((c) => c.riskLevel));
    if (levels.size > 1) {
      results.push({
        type: "same_category_diff_level",
        severity: levels.has("high") ? "high" : "medium",
        description: `同类型条款被标注了不同风险等级 (${[...levels].join("、")})`,
        relatedClauseIds: group.map((c) => c.id),
      });
    }
  }

  // 2. Same risk word, different levels across clauses
  const wordLevelMap = new Map<string, Array<{ clauseId: string; level: RiskLevel }>>();
  for (const c of clauses) {
    const parsed = parseClauseText(c.clauseText);
    for (const [word, level] of parsed.riskWordMap) {
      const entries = wordLevelMap.get(word) ?? [];
      entries.push({ clauseId: c.id, level });
      wordLevelMap.set(word, entries);
    }
  }

  for (const [word, entries] of wordLevelMap) {
    const levels = new Set(entries.map((e) => e.level));
    if (levels.size > 1) {
      results.push({
        type: "same_word_diff_level",
        severity: "medium",
        description: `风险词"${word}"在不同条款中被标注为不同等级 (${[...levels].join("、")})`,
        relatedClauseIds: entries.map((e) => e.clauseId),
      });
    }
  }

  // 3. Missing risk word — known risk word appears in non-risk clause but unmarked
  const allRiskWords = new Set(wordLevelMap.keys());
  for (const c of clauses) {
    if (c.riskLevel === "low" || c.riskLevel === "info") {
      const found: string[] = [];
      for (const riskWord of allRiskWords) {
        if (c.clauseText.includes(riskWord)) {
          found.push(riskWord);
        }
      }
      if (found.length > 0) {
        results.push({
          type: "missing_risk_word",
          severity: "medium",
          description: `条款（第${c.pageNumber ?? "?"}页）包含已知风险词"${found.join('"、"')}"但未标记为风险`,
          relatedClauseIds: [c.id],
        });
      }
    }
  }

  return results;
}
