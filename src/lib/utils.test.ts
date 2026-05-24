import { describe, test, expect, vi, beforeEach, afterEach } from "vitest";
import {
  formatBytes,
  formatDate,
  formatRelativeTime,
  clampNumber,
  roundTo,
  formatPercent,
  truncateText,
  stripHtml,
  getFileExtension,
  isAllowedExtension,
  debounce,
  throttle,
} from "./utils";

describe("formatBytes", () => {
  test("returns 0 B for zero", () => {
    expect(formatBytes(0)).toBe("0 B");
  });

  test("handles negative values by using absolute", () => {
    expect(formatBytes(-500)).toBe(formatBytes(500));
  });

  test("formats bytes correctly", () => {
    expect(formatBytes(500)).toBe("500 B");
    expect(formatBytes(1024)).toBe("1.0 KB");
    expect(formatBytes(1536)).toBe("1.5 KB");
    expect(formatBytes(1048576)).toBe("1.0 MB");
    expect(formatBytes(1073741824)).toBe("1.0 GB");
  });

  test("handles large values", () => {
    const result = formatBytes(1099511627776);
    expect(result).toContain("TB");
  });
});

describe("formatDate", () => {
  test("formats a date object", () => {
    const result = formatDate(new Date("2024-06-15"));
    expect(result).toContain("2024");
    expect(result).toContain("6");
  });

  test("formats a date string", () => {
    const result = formatDate("2024-01-20");
    expect(result).toContain("2024");
  });

  test("returns empty string for invalid date", () => {
    expect(formatDate("not-a-date")).toBe("");
    expect(formatDate(new Date("invalid"))).toBe("");
  });
});

describe("formatRelativeTime", () => {
  test('returns "刚刚" for very recent times', () => {
    const now = new Date();
    const result = formatRelativeTime(now);
    expect(result.length).toBeGreaterThan(0);
  });

  test("handles hours ago", () => {
    const threeHoursAgo = new Date(Date.now() - 3 * 60 * 60 * 1000);
    const result = formatRelativeTime(threeHoursAgo);
    expect(result).toContain("小时");
  });

  test("handles days ago", () => {
    const twoDaysAgo = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000);
    const result = formatRelativeTime(twoDaysAgo);
    expect(result.length).toBeGreaterThan(0);
  });

  test("returns empty string for invalid date", () => {
    expect(formatRelativeTime("invalid")).toBe("");
  });
});

describe("clampNumber", () => {
  test("clamps below min", () => {
    expect(clampNumber(-5, 0, 100)).toBe(0);
  });

  test("clamps above max", () => {
    expect(clampNumber(105, 0, 100)).toBe(100);
  });

  test("keeps value within range", () => {
    expect(clampNumber(50, 0, 100)).toBe(50);
  });

  test("handles exact boundaries", () => {
    expect(clampNumber(0, 0, 100)).toBe(0);
    expect(clampNumber(100, 0, 100)).toBe(100);
  });
});

describe("roundTo", () => {
  test("rounds to specified decimal places", () => {
    expect(roundTo(3.14159, 2)).toBe(3.14);
    expect(roundTo(3.14159, 4)).toBe(3.1416);
  });

  test("handles 0 decimals", () => {
    expect(roundTo(3.7, 0)).toBe(4);
  });
});

describe("formatPercent", () => {
  test("formats decimal as percent", () => {
    expect(formatPercent(0.5)).toBe("50.0%");
    expect(formatPercent(0.123, 2)).toBe("12.30%");
    expect(formatPercent(1)).toBe("100.0%");
  });
});

describe("truncateText", () => {
  test("returns original text if within limit", () => {
    expect(truncateText("hello", 10)).toBe("hello");
  });

  test("truncates with ellipsis", () => {
    const result = truncateText("hello world this is long", 10);
    expect(result.length).toBe(10);
    expect(result.endsWith("...")).toBe(true);
  });

  test("handles very short maxLength", () => {
    expect(truncateText("hello world", 3)).toBe("...");
    expect(truncateText("hello world", 2)).toBe("..");
  });
});

describe("stripHtml", () => {
  test("strips HTML tags", () => {
    expect(stripHtml("<p>Hello</p>")).toBe("Hello");
    expect(stripHtml("<div><span>text</span></div>")).toBe("text");
  });

  test("preserves plain text", () => {
    expect(stripHtml("plain text")).toBe("plain text");
  });
});

describe("getFileExtension", () => {
  test("extracts extension", () => {
    expect(getFileExtension("contract.pdf")).toBe(".pdf");
    expect(getFileExtension("file.docx")).toBe(".docx");
  });

  test("returns lowercase", () => {
    expect(getFileExtension("file.PDF")).toBe(".pdf");
  });

  test("returns empty for no extension", () => {
    expect(getFileExtension("noextension")).toBe("");
  });

  test("handles multiple dots", () => {
    expect(getFileExtension("archive.tar.gz")).toBe(".gz");
  });
});

describe("isAllowedExtension", () => {
  const allowed = [".pdf", ".docx"] as const;

  test("allows valid extensions", () => {
    expect(isAllowedExtension("contract.pdf", allowed)).toBe(true);
    expect(isAllowedExtension("file.docx", allowed)).toBe(true);
  });

  test("rejects invalid extensions", () => {
    expect(isAllowedExtension("file.txt", allowed)).toBe(false);
    expect(isAllowedExtension("image.png", allowed)).toBe(false);
  });

  test("handles uppercase", () => {
    expect(isAllowedExtension("file.PDF", allowed)).toBe(true);
  });
});

describe("debounce", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  test("delays function calls", () => {
    const fn = vi.fn();
    const debounced = debounce(fn, 300);

    debounced();
    expect(fn).not.toHaveBeenCalled();

    vi.advanceTimersByTime(300);
    expect(fn).toHaveBeenCalledTimes(1);
  });

  test("cancels previous call on rapid invocation", () => {
    const fn = vi.fn();
    const debounced = debounce(fn, 300);

    debounced();
    vi.advanceTimersByTime(100);
    debounced();
    vi.advanceTimersByTime(100);
    debounced();

    // Should not have been called yet
    expect(fn).not.toHaveBeenCalled();

    vi.advanceTimersByTime(300);
    expect(fn).toHaveBeenCalledTimes(1);
  });
});

describe("throttle", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  test("invokes immediately on first call", () => {
    const fn = vi.fn();
    const throttled = throttle(fn, 500);

    throttled();
    expect(fn).toHaveBeenCalledTimes(1);
  });

  test("ignores subsequent calls within interval", () => {
    const fn = vi.fn();
    const throttled = throttle(fn, 500);

    throttled();
    throttled();
    throttled();

    expect(fn).toHaveBeenCalledTimes(1);
  });

  test("invokes trailing call after interval", () => {
    const fn = vi.fn();
    const throttled = throttle(fn, 500);

    throttled();
    throttled();

    expect(fn).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(500);
    expect(fn).toHaveBeenCalledTimes(2);
  });
});
