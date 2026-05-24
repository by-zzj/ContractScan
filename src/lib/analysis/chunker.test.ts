import { describe, it, expect } from "vitest";
import { chunkDocument } from "@/lib/analysis/chunker";

// Helper: generate a paragraph that's comfortably above MIN_CLAUSE_CHARS (50)
function para(text: string, repeat = 3): string {
  return text.repeat(repeat);
}

describe("chunkDocument", () => {
  it("returns empty array for text below MIN_CLAUSE_CHARS", () => {
    const result = chunkDocument("短文本", 1);
    expect(result).toEqual([]);
  });

  it("splits plain paragraphs when no headings are detected", () => {
    const p = para("甲方应履行以下义务。本合同项下的所有条款对双方均有约束力。甲方应确保其提供的服务符合行业标准和质量要求。");
    const text = p + "\n\n" + p;

    const result = chunkDocument(text, 2);
    expect(result.length).toBeGreaterThanOrEqual(2);
  });

  it("detects structured Chinese article headings (第X条)", () => {
    const body = para("甲方同意向乙方提供技术服务、咨询服务及其他相关支持。乙方应按照合同约定的标准和期限接受甲方提供的服务。");

    const text = [
      "第一条 合同标的",
      body,
      "第二条 合同价款与支付方式",
      body,
      "第三条 双方权利与义务",
      body,
    ].join("\n\n");

    const result = chunkDocument(text, 1);
    expect(result.length).toBeGreaterThanOrEqual(3);
    expect(result.some((c) => c.title.includes("第一条"))).toBe(true);
    expect(result.some((c) => c.title.includes("第二条"))).toBe(true);
    expect(result.some((c) => c.title.includes("第三条"))).toBe(true);
  });

  it("detects English number-based headings like '1. Definitions'", () => {
    const body = para("All capitalized terms used in this Agreement shall have the meanings set forth in this Section. ");

    const text = [
      "1. Definitions",
      body,
      "2. Payment Terms",
      body,
      "3. Term and Termination",
      body,
    ].join("\n\n");

    const result = chunkDocument(text, 1);
    expect(result.length).toBeGreaterThanOrEqual(3);
  });

  it("handles text without any heading patterns as paragraph fallback", () => {
    const p = para("本协议旨在规范双方的权利义务关系。所有条款均具有法律约束力。双方应本着诚实信用原则履行本合同。任何一方违反本合同约定的，应承担违约责任。");

    const text = p + "\n\n" + p;
    const result = chunkDocument(text, 1);
    expect(result.length).toBeGreaterThanOrEqual(2);
    expect(result[0].title).toBeTruthy();
  });

  it("includes page numbers in all chunks", () => {
    const body = para("这是合同内容，包含详细的定义、解释条款、适用范围说明以及双方约定的具体事项。");

    const text = [
      "第一条 定义",
      body,
      "第二条 付款安排",
      body,
    ].join("\n\n");

    const result = chunkDocument(text, 5);
    expect(result.length).toBeGreaterThanOrEqual(2);
    for (const chunk of result) {
      expect(chunk.pageNumber).toBeGreaterThanOrEqual(1);
      expect(chunk.pageNumber).toBeLessThanOrEqual(5);
    }
  });

  it("handles mixed Chinese and English heading formats", () => {
    const body1 = para("在本合同中，除非上下文另有规定，下列术语具有以下含义。In this Contract, unless the context otherwise requires. ");
    const body2 = para("买方应在收到卖方开具的有效发票后三十日内支付全部合同价款。逾期支付的，应承担违约责任。");

    const text = [
      "Section 1 定义与解释",
      body1,
      "第二条 付款条款",
      body2,
    ].join("\n\n");

    const result = chunkDocument(text, 1);
    expect(result.length).toBeGreaterThanOrEqual(2);
  });

  it("produces chunks with correct shape properties", () => {
    const body = para("这是一条用于测试的条款内容。它包含了足够的文本长度以确保能够通过chunker的最小字符数限制检查。条款内容涉及合同双方的权利义务关系。");

    const text = "第一条 测试条款\n" + body;

    const result = chunkDocument(text, 1);
    expect(result.length).toBeGreaterThanOrEqual(1);
    for (const chunk of result) {
      expect(typeof chunk.text).toBe("string");
      expect(chunk.text.length).toBeGreaterThan(0);
      expect(typeof chunk.title).toBe("string");
      expect(typeof chunk.pageNumber).toBe("number");
      expect(typeof chunk.estimatedTokens).toBe("number");
      expect(chunk.estimatedTokens).toBeGreaterThan(0);
    }
  });
});
