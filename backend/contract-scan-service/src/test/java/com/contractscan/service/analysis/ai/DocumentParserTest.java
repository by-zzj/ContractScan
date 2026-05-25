package com.contractscan.service.analysis.ai;

import com.contractscan.common.exception.AppException;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@DisplayName("DocumentParser")
class DocumentParserTest {

    private final DocumentParser parser = new DocumentParser();

    @Nested
    @DisplayName("parse")
    class ParseTests {

        @Test
        @DisplayName("parses PDF and returns text with page count header")
        void shouldParsePdfBytes() throws Exception {
            byte[] pdfBytes = createMinimalPdf("Hello World\nThis is a test PDF.");

            String result = parser.parse(pdfBytes, "pdf");

            assertThat(result).startsWith("---PAGES:");
            assertThat(result).contains("Hello World");
            assertThat(result).contains("This is a test PDF.");
        }

        @Test
        @DisplayName("parses DOCX and returns paragraph text")
        void shouldParseDocxBytes() throws Exception {
            byte[] docxBytes = createMinimalDocx("Contract Clause 1\nThe parties agree to the terms.");

            String result = parser.parse(docxBytes, "docx");

            assertThat(result).contains("Contract Clause 1");
            assertThat(result).contains("The parties agree to the terms.");
        }

        @Test
        @DisplayName("parses DOCX and skips blank paragraphs")
        void shouldSkipBlankParagraphsInDocx() throws Exception {
            byte[] docxBytes = createDocxWithBlankParagraph();

            String result = parser.parse(docxBytes, "docx");

            // Blank paragraph should be skipped; only non-blank text should appear
            assertThat(result).contains("Valid paragraph");
            assertThat(result).doesNotContain("    ");
            // The result should not have blank lines for empty paragraphs
            assertThat(result.trim()).isEqualTo("Valid paragraph");
        }

        @Test
        @DisplayName("throws invalidFileType for unsupported file type")
        void shouldThrowForUnsupportedType() {
            byte[] bytes = "plain text content".getBytes(StandardCharsets.UTF_8);

            assertThatThrownBy(() -> parser.parse(bytes, "txt"))
                    .isInstanceOf(AppException.class)
                    .extracting("statusCode")
                    .isEqualTo(415);
        }

        @Test
        @DisplayName("throws for unsupported type regardless of case")
        void shouldThrowForUnsupportedTypeCaseInsensitive() {
            byte[] bytes = "content".getBytes(StandardCharsets.UTF_8);

            assertThatThrownBy(() -> parser.parse(bytes, "TXT"))
                    .isInstanceOf(AppException.class)
                    .extracting("statusCode")
                    .isEqualTo(415);
        }

        @Test
        @DisplayName("parses PDF with lowercase file type")
        void shouldParsePdfWithUppercaseFileType() throws Exception {
            byte[] pdfBytes = createMinimalPdf("PDF content");

            String result = parser.parse(pdfBytes, "PDF");

            assertThat(result).startsWith("---PAGES:");
            assertThat(result).contains("PDF content");
        }
    }

    // --- helpers ---

    /**
     * Creates a minimal valid PDF with the given text content on one page.
     */
    private static byte[] createMinimalPdf(String text) throws IOException {
        String streamContent = "BT /F1 12 Tf 100 700 Td (" + escapePdfString(text) + ") Tj ET";

        StringBuilder sb = new StringBuilder();
        sb.append("%PDF-1.4\n");

        long offset1 = sb.length();
        sb.append("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");

        long offset2 = sb.length();
        sb.append("2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n");

        long offset3 = sb.length();
        sb.append("3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << >> >>\nendobj\n");

        long offset4 = sb.length();
        byte[] streamBytes = streamContent.getBytes(StandardCharsets.ISO_8859_1);
        sb.append("4 0 obj\n<< /Length ").append(streamBytes.length).append(" >>\nstream\n");

        String prefix = sb.toString();
        String suffix = "\nendstream\nendobj\n";

        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        baos.write(prefix.getBytes(StandardCharsets.ISO_8859_1));
        baos.write(streamBytes);
        baos.write(suffix.getBytes(StandardCharsets.ISO_8859_1));

        long xrefOffset = baos.size();

        // xref entries must be exactly 20 bytes each (PDF spec uses \r\n)
        String xref = "xref\n0 5\n" +
                "0000000000 65535 f \r\n" +
                String.format("%010d 00000 n \r\n", offset1) +
                String.format("%010d 00000 n \r\n", offset2) +
                String.format("%010d 00000 n \r\n", offset3) +
                String.format("%010d 00000 n \r\n", offset4);
        String trailer = "trailer\n<< /Size 5 /Root 1 0 R >>\nstartxref\n" + xrefOffset + "\n%%EOF\n";

        baos.write(xref.getBytes(StandardCharsets.ISO_8859_1));
        baos.write(trailer.getBytes(StandardCharsets.ISO_8859_1));

        return baos.toByteArray();
    }

    private static String escapePdfString(String text) {
        // Escape parentheses and backslashes in PDF literal strings
        return text.replace("\\", "\\\\")
                .replace("(", "\\(")
                .replace(")", "\\)")
                .replace("\n", "\\n");
    }

    /**
     * Creates a minimal valid DOCX file with a single paragraph.
     */
    private byte[] createMinimalDocx(String text) throws IOException {
        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        try (ZipOutputStream zos = new ZipOutputStream(baos)) {

            // [Content_Types].xml
            zos.putNextEntry(new ZipEntry("[Content_Types].xml"));
            zos.write(("<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>" +
                    "<Types xmlns=\"http://schemas.openxmlformats.org/package/2006/content-types\">" +
                    "<Default Extension=\"rels\" ContentType=\"application/vnd.openxmlformats-package.relationships+xml\"/>" +
                    "<Default Extension=\"xml\" ContentType=\"application/xml\"/>" +
                    "<Override PartName=\"/word/document.xml\" " +
                    "ContentType=\"application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml\"/>" +
                    "</Types>").getBytes(StandardCharsets.UTF_8));
            zos.closeEntry();

            // _rels/.rels
            zos.putNextEntry(new ZipEntry("_rels/.rels"));
            zos.write(("<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>" +
                    "<Relationships xmlns=\"http://schemas.openxmlformats.org/package/2006/relationships\">" +
                    "<Relationship Id=\"rId1\" " +
                    "Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument\" " +
                    "Target=\"word/document.xml\"/>" +
                    "</Relationships>").getBytes(StandardCharsets.UTF_8));
            zos.closeEntry();

            // word/document.xml
            zos.putNextEntry(new ZipEntry("word/document.xml"));
            zos.write(("<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>" +
                    "<w:document xmlns:w=\"http://schemas.openxmlformats.org/wordprocessingml/2006/main\">" +
                    "<w:body>" +
                    "<w:p><w:r><w:t xml:space=\"preserve\">" + escapeXml(text) + "</w:t></w:r></w:p>" +
                    "</w:body>" +
                    "</w:document>").getBytes(StandardCharsets.UTF_8));
            zos.closeEntry();
        }
        return baos.toByteArray();
    }

    /**
     * Creates a minimal DOCX with one valid paragraph and one blank paragraph.
     */
    private byte[] createDocxWithBlankParagraph() throws IOException {
        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        try (ZipOutputStream zos = new ZipOutputStream(baos)) {

            zos.putNextEntry(new ZipEntry("[Content_Types].xml"));
            zos.write(("<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>" +
                    "<Types xmlns=\"http://schemas.openxmlformats.org/package/2006/content-types\">" +
                    "<Default Extension=\"rels\" ContentType=\"application/vnd.openxmlformats-package.relationships+xml\"/>" +
                    "<Default Extension=\"xml\" ContentType=\"application/xml\"/>" +
                    "<Override PartName=\"/word/document.xml\" " +
                    "ContentType=\"application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml\"/>" +
                    "</Types>").getBytes(StandardCharsets.UTF_8));
            zos.closeEntry();

            zos.putNextEntry(new ZipEntry("_rels/.rels"));
            zos.write(("<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>" +
                    "<Relationships xmlns=\"http://schemas.openxmlformats.org/package/2006/relationships\">" +
                    "<Relationship Id=\"rId1\" " +
                    "Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument\" " +
                    "Target=\"word/document.xml\"/>" +
                    "</Relationships>").getBytes(StandardCharsets.UTF_8));
            zos.closeEntry();

            zos.putNextEntry(new ZipEntry("word/document.xml"));
            zos.write(("<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>" +
                    "<w:document xmlns:w=\"http://schemas.openxmlformats.org/wordprocessingml/2006/main\">" +
                    "<w:body>" +
                    "<w:p><w:r><w:t xml:space=\"preserve\">Valid paragraph</w:t></w:r></w:p>" +
                    "<w:p></w:p>" +  // blank paragraph (no runs)
                    "</w:body>" +
                    "</w:document>").getBytes(StandardCharsets.UTF_8));
            zos.closeEntry();
        }
        return baos.toByteArray();
    }

    private String escapeXml(String text) {
        return text.replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;")
                .replace("'", "&apos;");
    }
}
