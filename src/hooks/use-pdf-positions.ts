"use client";

import { useState, useEffect, useRef } from "react";
import type { ContractClause } from "@/types/domain";

interface TextItem {
  str: string;
  transform: number[];
  width: number;
  height: number;
}

interface PageText {
  pageNumber: number;
  text: string;
  items: TextItem[];
}

interface TextPosition {
  pageNumber: number;
  boundingBoxes: Array<{
    x: number;
    y: number;
    width: number;
    height: number;
  }>;
}

function normalizeText(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

function mergeBoundingBoxes(
  boxes: Array<{ x: number; y: number; width: number; height: number }>,
): Array<{ x: number; y: number; width: number; height: number }> {
  if (boxes.length <= 1) return boxes;

  const avgHeight = boxes.reduce((s, b) => s + b.height, 0) / boxes.length;
  const yTolerance = Math.max(avgHeight / 2, 1);

  const rows = new Map<number, typeof boxes>();
  for (const box of boxes) {
    let foundKey: number | null = null;
    for (const [key] of rows) {
      if (Math.abs(key - box.y) <= yTolerance) { foundKey = key; break; }
    }
    const targetKey = foundKey ?? box.y;
    if (!rows.has(targetKey)) rows.set(targetKey, []);
    rows.get(targetKey)!.push(box);
  }

  const merged: typeof boxes = [];
  for (const [, rowBoxes] of rows) {
    rowBoxes.sort((a, b) => a.x - b.x);
    let current = { ...rowBoxes[0] };
    for (let i = 1; i < rowBoxes.length; i++) {
      const gap = rowBoxes[i].x - (current.x + current.width);
      if (gap <= current.height * 0.5) {
        const rightEdge = Math.max(current.x + current.width, rowBoxes[i].x + rowBoxes[i].width);
        current.width = rightEdge - current.x;
        current.height = Math.max(current.height, rowBoxes[i].height);
      } else {
        merged.push({ ...current });
        current = { ...rowBoxes[i] };
      }
    }
    merged.push(current);
  }

  return merged;
}

function matchSingleClause(
  clauseText: string,
  pageTexts: PageText[],
  occurrenceMap: Map<string, number>,
): TextPosition | null {
  const normalizedClause = normalizeText(clauseText);
  if (!normalizedClause) return null;

  for (const page of pageTexts) {
    const pageText = normalizeText(page.text);
    let searchFrom = 0;

    while (true) {
      const matchIndex = pageText.indexOf(normalizedClause, searchFrom);
      if (matchIndex === -1) break;

      const occurrenceKey = `${page.pageNumber}:${normalizedClause}`;
      const seenCount = occurrenceMap.get(occurrenceKey) ?? 0;
      const currentOccurrence = seenCount + 1;
      occurrenceMap.set(occurrenceKey, currentOccurrence);

      const matchStart = matchIndex;
      const matchEnd = matchIndex + normalizedClause.length;

      const boundingBoxes: Array<{
        x: number;
        y: number;
        width: number;
        height: number;
      }> = [];

      let normalizedPos = 0;

      for (let itemIdx = 0; itemIdx < page.items.length; itemIdx++) {
        const item = page.items[itemIdx];
        const itemNorm = normalizeText(item.str);
        const itemNormLen = itemNorm.length;

        if (itemNormLen === 0) continue;

        const itemNormStart = normalizedPos;
        const itemNormEnd = normalizedPos + itemNormLen;

        if (itemNormEnd > matchStart && itemNormStart < matchEnd) {
          boundingBoxes.push({
            x: item.transform[4],
            y: item.transform[5],
            width: item.width,
            height: item.height,
          });
        }

        normalizedPos += itemNormLen;
        if (itemIdx < page.items.length - 1) {
          const nextNorm = normalizeText(page.items[itemIdx + 1].str);
          if (nextNorm.length > 0) normalizedPos += 1;
        }
      }

      if (boundingBoxes.length > 0) {
        return { pageNumber: page.pageNumber, boundingBoxes: mergeBoundingBoxes(boundingBoxes) };
      }

      searchFrom = matchIndex + normalizedClause.length;
    }
  }

  return null;
}

export function usePdfPositions(
  fileUrl: string | null,
  clauses: ContractClause[],
): {
  positions: Map<string, TextPosition>;
  loading: boolean;
  error: string | null;
} {
  const [positions, setPositions] = useState<Map<string, TextPosition>>(new Map());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const startedRef = useRef(false);

  useEffect(() => {
    if (!fileUrl || clauses.length === 0) return;

    const needsExtraction = clauses.some((c) => !c.positionData);
    if (!needsExtraction) return;
    if (startedRef.current) return;
    startedRef.current = true;

    let cancelled = false;

    async function extract() {
      setLoading(true);
      setError(null);

      try {
        const pdfjsLib = await import("pdfjs-dist");
        pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

        const loadingTask = pdfjsLib.getDocument(fileUrl!);
        const pdf = await loadingTask.promise;

        const pageTexts: PageText[] = [];

        for (let i = 1; i <= pdf.numPages; i++) {
          if (cancelled) return;
          const page = await pdf.getPage(i);
          const textContent = await page.getTextContent();

          const items: TextItem[] = [];
          const strs: string[] = [];

          for (const item of textContent.items) {
            const textItem = item as unknown as TextItem;
            if (!textItem.str) continue;
            items.push(textItem);
            strs.push(textItem.str);
          }

          if (items.length > 0) {
            pageTexts.push({ pageNumber: i, text: strs.join(" "), items });
          }
        }

        if (cancelled) return;

        const newPositions = new Map<string, TextPosition>();
        const occurrenceMap = new Map<string, number>();

        for (const clause of clauses) {
          if (clause.positionData) continue;
          const position = matchSingleClause(clause.clauseText, pageTexts, occurrenceMap);
          if (position) {
            newPositions.set(clause.id, position);
          }
        }

        if (cancelled) return;
        setPositions(newPositions);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "位置提取失败");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    extract();

    return () => {
      cancelled = true;
    };
  }, [fileUrl, clauses]);

  return { positions, loading, error };
}
