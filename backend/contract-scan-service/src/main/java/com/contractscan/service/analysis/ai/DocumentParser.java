package com.contractscan.service.analysis.ai;

import com.contractscan.common.exception.BusinessExceptions;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.apache.poi.xwpf.usermodel.XWPFDocument;
import org.apache.poi.xwpf.usermodel.XWPFParagraph;
import org.springframework.stereotype.Component;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;

@Component
public class DocumentParser {

    public String parse(byte[] fileBytes, String fileType) {
        return switch (fileType.toLowerCase()) {
            case "pdf" -> parsePdf(fileBytes);
            case "docx" -> parseDocx(fileBytes);
            default -> throw BusinessExceptions.invalidFileType();
        };
    }

    private String parsePdf(byte[] fileBytes) {
        try (PDDocument document = Loader.loadPDF(fileBytes)) {
            PDFTextStripper stripper = new PDFTextStripper();
            stripper.setSortByPosition(true);
            String text = stripper.getText(document);
            int pageCount = document.getNumberOfPages();
            return "---PAGES:" + pageCount + "---\n" + text;
        } catch (IOException e) {
            throw BusinessExceptions.aiServiceError("PDF文件解析失败");
        }
    }

    private String parseDocx(byte[] fileBytes) {
        try (InputStream is = new ByteArrayInputStream(fileBytes);
             XWPFDocument document = new XWPFDocument(is)) {
            StringBuilder sb = new StringBuilder();
            for (XWPFParagraph paragraph : document.getParagraphs()) {
                String text = paragraph.getText();
                if (text != null && !text.isBlank()) {
                    sb.append(text).append("\n");
                }
            }
            return sb.toString();
        } catch (IOException e) {
            throw BusinessExceptions.aiServiceError("DOCX文件解析失败");
        }
    }
}
