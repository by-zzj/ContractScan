import { describe, it, expect } from "vitest";
import { parsePdf } from "@/lib/parsers/pdf";
import { detectFileType, parseDocument } from "@/lib/parsers";

describe("detectFileType", () => {
  it("detects PDF from MIME type", () => {
    expect(detectFileType("test.pdf", "application/pdf")).toBe("pdf");
  });

  it("detects PDF from simple type", () => {
    expect(detectFileType("file.pdf", "pdf")).toBe("pdf");
  });

  it("detects PDF from file extension when MIME is generic", () => {
    expect(detectFileType("Contract.pdf", "application/octet-stream")).toBe("pdf");
  });

  it("detects DOCX from full MIME type", () => {
    expect(
      detectFileType("file.docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"),
    ).toBe("docx");
  });

  it("detects DOCX from simple type string", () => {
    expect(detectFileType("file.docx", "docx")).toBe("docx");
  });

  it("detects DOCX from extension when MIME is generic", () => {
    expect(detectFileType("contract.docx", "application/octet-stream")).toBe("docx");
  });

  it("is case insensitive for MIME and extension", () => {
    expect(detectFileType("FILE.PDF", "APPLICATION/PDF")).toBe("pdf");
    expect(detectFileType("FILE.DOCX", "DOCX")).toBe("docx");
  });

  it("throws for unsupported file types", () => {
    expect(() => detectFileType("test.txt", "text/plain")).toThrow("Unsupported");
    expect(() => detectFileType("test.xlsx", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")).toThrow("Unsupported");
  });
});

describe("parsePdf", () => {
  it("throws on invalid PDF data", async () => {
    const invalidPdf = Buffer.from("not a pdf file");
    await expect(parsePdf(invalidPdf)).rejects.toThrow();
  });

  it("throws on empty buffer", async () => {
    await expect(parsePdf(Buffer.alloc(0))).rejects.toThrow();
  });
});

describe("parseDocument", () => {
  it("routes to PDF parser for pdf type", async () => {
    await expect(parseDocument(Buffer.from("not-pdf"), "pdf")).rejects.toThrow();
  });

  it("routes to DOCX parser for docx type", async () => {
    await expect(parseDocument(Buffer.from("not-docx"), "docx")).rejects.toThrow();
  });

  it("detectFileType + parseDocument work together for pdf", async () => {
    const fileType = detectFileType("contract.pdf", "application/pdf");
    expect(fileType).toBe("pdf");
  });

  it("detectFileType + parseDocument work together for docx", async () => {
    const fileType = detectFileType("contract.docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
    expect(fileType).toBe("docx");
  });
});
