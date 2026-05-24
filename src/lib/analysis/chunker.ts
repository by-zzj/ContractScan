// =============================================================================
// Clause Chunker — Splits contract text into analyzable clause chunks.
// =============================================================================

import type { ClauseChunk } from "@/types/ai";
import { MAX_CLAUSE_CHARS, MIN_CLAUSE_CHARS } from "@/lib/constants";

// Common Chinese/English clause heading patterns
// Each pattern must only match the heading line, not consume body text.
// Using [^\n] boundaries to prevent greedy matching across paragraphs.
const CLAUSE_HEADING_PATTERNS = [
  /第[一二三四五六七八九十百千\d]+条[^\n]{0,60}/g,
  /第[一二三四五六七八九十百千\d]+章[^\n]{0,60}/g,
  /\d+\.\s+[A-Z][^\n]{0,60}/g,
  /Article\s+\d+[^\n]{0,30}/gi,
  /Section\s+\d+[^\n]{0,30}/gi,
];

export function chunkDocument(text: string, pageCount: number): ClauseChunk[] {
  const chunks: ClauseChunk[] = [];
  const sections = splitByHeadings(text);

  let currentPage = 1;
  const charsPerPage = Math.max(1, Math.ceil(text.length / pageCount));

  for (const section of sections) {
    const trimmed = section.text.trim();
    if (trimmed.length < MIN_CLAUSE_CHARS) continue;

    const estimatedTokens = Math.ceil(trimmed.length * 0.5);

    // If section is too large, split it further by paragraphs
    if (trimmed.length > MAX_CLAUSE_CHARS) {
      const subChunks = splitLargeSection(trimmed, section.title, currentPage, charsPerPage);
      chunks.push(...subChunks);
    } else {
      chunks.push({
        text: trimmed,
        title: section.title || "未命名条款",
        pageNumber: currentPage,
        estimatedTokens,
      });
    }

    currentPage = Math.min(pageCount, Math.ceil(section.endOffset / charsPerPage));
  }

  return chunks;
}

interface TextSection {
  title: string;
  text: string;
  endOffset: number;
}

function splitByHeadings(text: string): TextSection[] {
  const sections: TextSection[] = [];

  // Try to find structured headings
  const allMatches: Array<{ index: number; text: string }> = [];

  for (const pattern of CLAUSE_HEADING_PATTERNS) {
    pattern.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = pattern.exec(text)) !== null) {
      allMatches.push({ index: match.index, text: match[0] });
    }
  }

  allMatches.sort((a, b) => a.index - b.index);

  if (allMatches.length === 0) {
    // No headings found — treat each paragraph as a clause
    const paragraphs = text.split(/\n\s*\n/);
    let offset = 0;
    for (let i = 0; i < paragraphs.length; i++) {
      const p = paragraphs[i].trim();
      if (!p) continue;
      offset = text.indexOf(p, offset);
      sections.push({
        title: `条款 ${i + 1}`,
        text: p,
        endOffset: offset + p.length,
      });
      offset += p.length;
    }
  } else {
    for (let i = 0; i < allMatches.length; i++) {
      const current = allMatches[i];
      const next = allMatches[i + 1];
      const bodyStart = current.index + current.text.length;
      const bodyEnd = next ? next.index : text.length;
      const body = text.slice(bodyStart, bodyEnd).trim();

      sections.push({
        title: current.text.trim(),
        text: body || current.text,
        endOffset: bodyEnd,
      });
    }

    // Text before the first heading
    if (allMatches.length > 0 && allMatches[0].index > 0) {
      const preamble = text.slice(0, allMatches[0].index).trim();
      if (preamble.length >= MIN_CLAUSE_CHARS) {
        sections.unshift({
          title: "前言",
          text: preamble,
          endOffset: allMatches[0].index,
        });
      }
    }
  }

  return sections;
}

function splitLargeSection(
  text: string,
  title: string,
  basePage: number,
  charsPerPage: number,
): ClauseChunk[] {
  const chunks: ClauseChunk[] = [];
  const paragraphs = text.split(/\n\s*\n/);

  let currentText = "";
  let partIndex = 1;

  for (const para of paragraphs) {
    if (currentText.length + para.length > MAX_CLAUSE_CHARS && currentText.length > 0) {
      const estimatedTokens = Math.ceil(currentText.length * 0.5);
      chunks.push({
        text: currentText.trim(),
        title: `${title}（${partIndex}）`,
        pageNumber: basePage,
        estimatedTokens,
      });
      partIndex++;
      currentText = para;
    } else {
      currentText += (currentText ? "\n\n" : "") + para;
    }
  }

  if (currentText.trim().length > 0) {
    const estimatedTokens = Math.ceil(currentText.length * 0.5);
    chunks.push({
      text: currentText.trim(),
      title: partIndex > 1 ? `${title}（${partIndex}）` : title,
      pageNumber: basePage,
      estimatedTokens,
    });
  }

  return chunks;
}
