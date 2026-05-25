// =============================================================================
// PDF Positions — Server-side PDF text position extraction using pdfjs-dist.
// =============================================================================

import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";

// -----------------------------------------------------------------------------
// Types
// -----------------------------------------------------------------------------

export interface TextItem {
  str: string;
  transform: number[];
  width: number;
  height: number;
}

export interface PageText {
  pageNumber: number;
  text: string;
  items: TextItem[];
  /** Pre-computed char offsets for each item in the joined page text. */
  itemCharOffsets: number[];
}

export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface TextPosition {
  pageNumber: number;
  boundingBoxes: BoundingBox[];
}

/** Multi-page position result when a clause spans pages. */
export interface TextPositionMultiPage {
  boxesByPage: Map<number, BoundingBox[]>;
}

// -----------------------------------------------------------------------------
// Helpers
// -----------------------------------------------------------------------------

function normalizeText(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

/**
 * Merge adjacent boxes on the same text line into a single rectangle.
 * Reduces visual fragmentation when a line is split across multiple TextItems.
 */
function mergeBoundingBoxes(boxes: BoundingBox[]): BoundingBox[] {
  if (boxes.length <= 1) return boxes;

  // Group by Y coordinate, tolerance = average height / 2
  const avgHeight = boxes.reduce((s, b) => s + b.height, 0) / boxes.length;
  const yTolerance = Math.max(avgHeight / 2, 1);

  const rows = new Map<number, BoundingBox[]>();
  for (const box of boxes) {
    let foundKey: number | null = null;
    for (const [key] of rows) {
      if (Math.abs(key - box.y) <= yTolerance) {
        foundKey = key;
        break;
      }
    }
    const targetKey = foundKey ?? box.y;
    if (!rows.has(targetKey)) rows.set(targetKey, []);
    rows.get(targetKey)!.push(box);
  }

  const merged: BoundingBox[] = [];
  for (const [, rowBoxes] of rows) {
    rowBoxes.sort((a, b) => a.x - b.x);
    let current = { ...rowBoxes[0] };
    for (let i = 1; i < rowBoxes.length; i++) {
      const gap = rowBoxes[i].x - (current.x + current.width);
      if (gap <= current.height * 0.5) {
        // Merge horizontally
        const rightEdge = Math.max(
          current.x + current.width,
          rowBoxes[i].x + rowBoxes[i].width,
        );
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

// -----------------------------------------------------------------------------
// extractPageTexts
// -----------------------------------------------------------------------------

/**
 * Extract text items with positions from a PDF buffer.
 * Returns page-by-page text content with per-item coordinates and pre-computed
 * character offsets to avoid cumulative drift when mapping matches to boxes.
 */
export async function extractPageTexts(buffer: Buffer): Promise<{
  pageTexts: PageText[];
  pageCount: number;
}> {
  const pageTexts: PageText[] = [];

  try {
    const loadingTask = getDocument({ data: new Uint8Array(buffer) });
    const pdf = await loadingTask.promise;

    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();

      const items: TextItem[] = [];
      const strs: string[] = [];
      const itemCharOffsets: number[] = [];

      let runningOffset = 0;

      for (const item of textContent.items) {
        const textItem = item as unknown as {
          str: string;
          transform: number[];
          width: number;
          height: number;
        };

        if (!textItem.str) continue;

        items.push({
          str: textItem.str,
          transform: textItem.transform,
          width: textItem.width,
          height: textItem.height,
        });

        itemCharOffsets.push(runningOffset);
        runningOffset += textItem.str.length + 1; // +1 for join separator
        strs.push(textItem.str);
      }

      if (items.length > 0) {
        pageTexts.push({
          pageNumber: i,
          text: strs.join(" "),
          items,
          itemCharOffsets,
        });
      }
    }

    return { pageTexts, pageCount: pdf.numPages };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    throw new Error(`Failed to extract PDF positions: ${message}`);
  }
}

// -----------------------------------------------------------------------------
// matchClausePosition
// -----------------------------------------------------------------------------

/**
 * Match clause text against page texts to find its bounding-box position.
 *
 * Uses a shared occurrenceMap to handle duplicate text: when the same clause
 * text appears at multiple positions in the document, each call consumes the
 * next occurrence.
 */
export async function matchClausePosition(
  clauseText: string,
  pageTexts: PageText[],
  sharedOccurrenceMap: Map<string, number>,
): Promise<TextPosition | null> {
  const normalizedClause = normalizeText(clauseText);

  if (!normalizedClause) return null;

  for (const page of pageTexts) {
    const pageText = normalizeText(page.text);
    let searchFrom = 0;

    while (true) {
      const matchIndex = pageText.indexOf(normalizedClause, searchFrom);

      if (matchIndex === -1) break;

      const occurrenceKey = `${page.pageNumber}:${normalizedClause}`;
      const seenCount = sharedOccurrenceMap.get(occurrenceKey) ?? 0;
      const currentOccurrence = seenCount + 1;
      sharedOccurrenceMap.set(occurrenceKey, currentOccurrence);

      const matchStart = matchIndex;
      const matchEnd = matchIndex + normalizedClause.length;

      // Walk through the page's text items using pre-computed offsets
      // to avoid cumulative drift from blank/whitespace TextItems.
      // The itemCharOffsets correspond to the position in strs.join(" "),
      // while normalizeText collapses whitespace. We work with the original
      // joined text to map between normalized and raw offsets.
      const boundingBoxes: BoundingBox[] = [];

      // Build a mapping: for each position in the original page text,
      // which positions in the normalized text it corresponds to.
      // Use item-level matching: for each item, check if its normalized
      // text overlaps with the normalized match range.
      let normalizedPos = 0;
      const rawJoined = page.items.map((it) => it.str).join(" ");

      for (let itemIdx = 0; itemIdx < page.items.length; itemIdx++) {
        const item = page.items[itemIdx];
        const itemRawLen = item.str.length;
        const itemNorm = normalizeText(item.str);
        const itemNormLen = itemNorm.length;

        if (itemNormLen === 0) {
          // Skip whitespace-only items — they contribute no text to
          // the normalized view, so normalizedPos stays unchanged.
          continue;
        }

        const itemNormStart = normalizedPos;
        const itemNormEnd = normalizedPos + itemNormLen;

        // Check overlap with normalized match range
        if (itemNormEnd > matchStart && itemNormStart < matchEnd) {
          const translateX = item.transform[4];
          const translateY = item.transform[5];

          boundingBoxes.push({
            x: translateX,
            y: translateY,
            width: item.width,
            height: item.height,
          });
        }

        normalizedPos += itemNormLen;
        // Add 1 for the space between items in the normalized view,
        // but only if this isn't the last item and the next item has content
        if (itemIdx < page.items.length - 1) {
          const nextItem = page.items[itemIdx + 1];
          const nextNorm = normalizeText(nextItem.str);
          if (nextNorm.length > 0) {
            normalizedPos += 1; // joining space
          }
        }
      }

      if (boundingBoxes.length > 0) {
        return {
          pageNumber: page.pageNumber,
          boundingBoxes: mergeBoundingBoxes(boundingBoxes),
        };
      }

      searchFrom = matchIndex + normalizedClause.length;
    }
  }

  return null;
}

// -----------------------------------------------------------------------------
// matchClausePositionMultiPage — collect boxes across all pages
// -----------------------------------------------------------------------------

/**
 * Like matchClausePosition but collects bounding boxes from ALL pages
 * where the clause text appears, returning a per-page map.
 */
export async function matchClausePositionMultiPage(
  clauseText: string,
  pageTexts: PageText[],
  sharedOccurrenceMap: Map<string, number>,
): Promise<TextPositionMultiPage | null> {
  const normalizedClause = normalizeText(clauseText);
  if (!normalizedClause) return null;

  const boxesByPage = new Map<number, BoundingBox[]>();

  for (const page of pageTexts) {
    const pageText = normalizeText(page.text);
    let searchFrom = 0;

    while (true) {
      const matchIndex = pageText.indexOf(normalizedClause, searchFrom);
      if (matchIndex === -1) break;

      const occurrenceKey = `${page.pageNumber}:${normalizedClause}`;
      const seenCount = sharedOccurrenceMap.get(occurrenceKey) ?? 0;
      const currentOccurrence = seenCount + 1;
      sharedOccurrenceMap.set(occurrenceKey, currentOccurrence);

      const matchStart = matchIndex;
      const matchEnd = matchIndex + normalizedClause.length;

      const pageBoxes: BoundingBox[] = [];
      let normalizedPos = 0;

      for (let itemIdx = 0; itemIdx < page.items.length; itemIdx++) {
        const item = page.items[itemIdx];
        const itemNorm = normalizeText(item.str);
        const itemNormLen = itemNorm.length;

        if (itemNormLen === 0) continue;

        const itemNormStart = normalizedPos;
        const itemNormEnd = normalizedPos + itemNormLen;

        if (itemNormEnd > matchStart && itemNormStart < matchEnd) {
          pageBoxes.push({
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

      if (pageBoxes.length > 0) {
        const existing = boxesByPage.get(page.pageNumber) ?? [];
        existing.push(...mergeBoundingBoxes(pageBoxes));
        boxesByPage.set(page.pageNumber, existing);
      }

      searchFrom = matchIndex + normalizedClause.length;
    }
  }

  return boxesByPage.size > 0 ? { boxesByPage } : null;
}
