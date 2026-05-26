package com.contractscan.service.export.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.contractscan.common.enums.WorkspaceRole;
import com.contractscan.common.exception.BusinessExceptions;
import com.contractscan.domain.entity.Contract;
import com.contractscan.domain.entity.ContractClause;
import com.contractscan.domain.mapper.ContractClauseMapper;
import com.contractscan.domain.mapper.ContractMapper;
import com.contractscan.service.export.ExportService;
import com.contractscan.service.workspace.WorkspaceAuthService;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.font.PDType0Font;
import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.CellStyle;
import org.apache.poi.ss.usermodel.Font;
import org.apache.poi.ss.usermodel.HorizontalAlignment;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.IOException;
import java.time.format.DateTimeFormatter;
import java.util.List;

@Service
public class ExportServiceImpl implements ExportService {

    private static final Logger log = LoggerFactory.getLogger(ExportServiceImpl.class);

    private static final DateTimeFormatter DATE_FMT = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");
    private static final float MARGIN = 50;
    private static final float PAGE_W = 595;
    private static final float PAGE_H = 842;

    private static final String[] FONT_PATHS_WIN = {
            "C:/Windows/Fonts/simsun.ttc",
            "C:/Windows/Fonts/simhei.ttf",
            "C:/Windows/Fonts/msyh.ttc",
    };
    private static final String[] FONT_PATHS_NIX = {
            "/usr/share/fonts/truetype/noto/NotoSansCJK-Regular.ttc",
            "/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc",
            "/usr/share/fonts/noto-cjk/NotoSansCJK-Regular.ttc",
            "/usr/share/fonts/truetype/droid/DroidSansFallbackFull.ttf",
            "/System/Library/Fonts/PingFang.ttc",
            "/System/Library/Fonts/STHeiti-Light.ttc",
    };

    private final ContractMapper contractMapper;
    private final ContractClauseMapper contractClauseMapper;
    private final WorkspaceAuthService workspaceAuthService;

    public ExportServiceImpl(ContractMapper contractMapper,
                             ContractClauseMapper contractClauseMapper,
                             WorkspaceAuthService workspaceAuthService) {
        this.contractMapper = contractMapper;
        this.contractClauseMapper = contractClauseMapper;
        this.workspaceAuthService = workspaceAuthService;
    }

    // ======================== Excel Export ========================

    @Override
    public byte[] exportContractExcel(String userId, String workspaceId, String contractId) {
        workspaceAuthService.requireWorkspaceMembership(userId, workspaceId, WorkspaceRole.VIEWER);

        Contract contract = getContract(workspaceId, contractId);
        List<ContractClause> clauses = getClauses(contractId);

        try (Workbook workbook = new XSSFWorkbook()) {
            CellStyle headerStyle = createHeaderStyle(workbook);
            CellStyle dataStyle = createDataStyle(workbook);

            createClausesSheet(workbook, headerStyle, dataStyle, clauses);
            createContractInfoSheet(workbook, headerStyle, dataStyle, contract);

            ByteArrayOutputStream baos = new ByteArrayOutputStream();
            workbook.write(baos);
            return baos.toByteArray();
        } catch (IOException e) {
            log.error("Failed to generate Excel export for contract {}", contractId, e);
            throw BusinessExceptions.internalError();
        }
    }

    // ======================== PDF Export ========================

    @Override
    public byte[] exportContractPdf(String userId, String workspaceId, String contractId) {
        workspaceAuthService.requireWorkspaceMembership(userId, workspaceId, WorkspaceRole.VIEWER);

        Contract contract = getContract(workspaceId, contractId);
        List<ContractClause> clauses = getClauses(contractId);

        try (PDDocument doc = new PDDocument()) {
            PDType0Font font = loadCjkFont(doc);
            float fontSize = 10;
            float lineH = 16;

            PdfWriter w = new PdfWriter(doc, font, fontSize, lineH);

            w.writeLine("合同风险分析报告", 16, true);
            w.writeLine("========================================", 10, false);
            w.newLine(4);

            w.writeLine("合同信息", 13, true);
            w.writeLine("文件名: " + contract.getFileName(), 10, false);
            w.writeLine("状态: " + contract.getStatus(), 10, false);
            w.writeLine("综合风险评分: "
                    + (contract.getOverallRiskScore() != null ? contract.getOverallRiskScore().toString() : "N/A"),
                    10, false);
            w.writeLine("高风险项: " + (contract.getHighRiskCount() != null ? contract.getHighRiskCount() : 0)
                    + "  |  中风险项: " + (contract.getMediumRiskCount() != null ? contract.getMediumRiskCount() : 0)
                    + "  |  低风险项: " + (contract.getLowRiskCount() != null ? contract.getLowRiskCount() : 0),
                    10, false);
            if (contract.getCreatedAt() != null) {
                w.writeLine("创建时间: " + contract.getCreatedAt().format(DATE_FMT), 10, false);
            }
            w.newLine(6);

            w.writeLine("条款清单 (" + clauses.size() + " 项)", 13, true);
            for (int i = 0; i < clauses.size(); i++) {
                ContractClause c = clauses.get(i);
                w.writeLine("---", 9, false);
                w.writeLine("风险等级: " + c.getRiskLevel()
                        + "  |  评分: " + (c.getRiskScore() != null ? c.getRiskScore().toString() : "N/A")
                        + "  |  类别: " + (c.getCategory() != null ? c.getCategory() : ""),
                        10, false);
                w.writeLine("条款: " + truncate(c.getClauseText(), 180), 10, false);
                if (c.getExplanation() != null && !c.getExplanation().isEmpty()) {
                    w.writeLine("解释: " + truncate(c.getExplanation(), 180), 10, false);
                }
                if (c.getSuggestion() != null && !c.getSuggestion().isEmpty()) {
                    w.writeLine("建议: " + truncate(c.getSuggestion(), 180), 10, false);
                }
                w.newLine(3);
            }

            w.close();

            ByteArrayOutputStream baos = new ByteArrayOutputStream();
            doc.save(baos);
            return baos.toByteArray();
        } catch (IOException e) {
            log.error("Failed to generate PDF export for contract {}", contractId, e);
            throw BusinessExceptions.internalError();
        }
    }

    // ======================== PDF internal writer ========================

    private class PdfWriter {
        private final PDDocument doc;
        private final PDType0Font font;
        private final float defaultFontSize;
        private final float lineHeight;

        private PDPage currentPage;
        private PDPageContentStream stream;
        private float y;

        PdfWriter(PDDocument doc, PDType0Font font, float defaultFontSize, float lineHeight) throws IOException {
            this.doc = doc;
            this.font = font;
            this.defaultFontSize = defaultFontSize;
            this.lineHeight = lineHeight;
            newPage();
        }

        void writeLine(String text, float size, boolean bold) throws IOException {
            if (y < MARGIN + 20) {
                newPage();
            }
            stream.beginText();
            stream.setFont(font, size);
            stream.newLineAtOffset(MARGIN, y);
            stream.showText(text);
            stream.endText();
            y -= lineHeight;
        }

        void newLine(float extra) {
            y -= extra;
        }

        void close() throws IOException {
            if (stream != null) {
                stream.close();
            }
        }

        private void newPage() throws IOException {
            if (stream != null) {
                stream.close();
            }
            currentPage = new PDPage();
            doc.addPage(currentPage);
            stream = new PDPageContentStream(doc, currentPage);
            y = PAGE_H - MARGIN;
        }
    }

    // ======================== Font loading ========================

    private PDType0Font loadCjkFont(PDDocument doc) throws IOException {
        for (String path : FONT_PATHS_WIN) {
            File f = new File(path);
            if (f.exists()) {
                return PDType0Font.load(doc, f);
            }
        }
        for (String path : FONT_PATHS_NIX) {
            File f = new File(path);
            if (f.exists()) {
                return PDType0Font.load(doc, f);
            }
        }
        throw new IOException(
                "No CJK font found. Install fonts-noto-cjk (Linux) or ensure SimSun/MSYH available (Windows).");
    }

    // ======================== Data helpers ========================

    private Contract getContract(String workspaceId, String contractId) {
        Contract contract = contractMapper.selectById(contractId);
        if (contract == null || !contract.getWorkspaceId().equals(workspaceId)) {
            throw BusinessExceptions.notFound("合同");
        }
        return contract;
    }

    private List<ContractClause> getClauses(String contractId) {
        return contractClauseMapper.selectList(
                new LambdaQueryWrapper<ContractClause>()
                        .eq(ContractClause::getContractId, contractId));
    }

    // ======================== Excel sheet builders ========================

    private void createClausesSheet(Workbook workbook, CellStyle headerStyle, CellStyle dataStyle,
                                     List<ContractClause> clauses) {
        Sheet sheet = workbook.createSheet("条款清单");
        String[] headers = {"条款内容", "风险等级", "风险评分", "类别", "解释", "建议"};

        Row headerRow = sheet.createRow(0);
        for (int i = 0; i < headers.length; i++) {
            Cell cell = headerRow.createCell(i);
            cell.setCellValue(headers[i]);
            cell.setCellStyle(headerStyle);
        }

        int rowIdx = 1;
        for (ContractClause c : clauses) {
            Row row = sheet.createRow(rowIdx++);
            setCell(row, 0, c.getClauseText(), dataStyle);
            setCell(row, 1, c.getRiskLevel(), dataStyle);
            setCell(row, 2, c.getRiskScore() != null ? c.getRiskScore().doubleValue() : null, dataStyle);
            setCell(row, 3, c.getCategory(), dataStyle);
            setCell(row, 4, c.getExplanation(), dataStyle);
            setCell(row, 5, c.getSuggestion(), dataStyle);
        }

        for (int i = 0; i < headers.length; i++) {
            sheet.autoSizeColumn(i);
        }
    }

    private void createContractInfoSheet(Workbook workbook, CellStyle headerStyle, CellStyle dataStyle,
                                          Contract c) {
        Sheet sheet = workbook.createSheet("合同信息");

        Row hRow = sheet.createRow(0);
        Cell h0 = hRow.createCell(0);
        h0.setCellValue("字段");
        h0.setCellStyle(headerStyle);
        Cell h1 = hRow.createCell(1);
        h1.setCellValue("值");
        h1.setCellStyle(headerStyle);

        String[][] rows = {
                {"合同ID", c.getId()},
                {"文件名", c.getFileName()},
                {"文件类型", c.getFileType()},
                {"文件大小(bytes)", c.getFileSize() != null ? c.getFileSize().toString() : ""},
                {"页数", c.getPageCount() != null ? c.getPageCount().toString() : ""},
                {"状态", c.getStatus()},
                {"综合风险评分", c.getOverallRiskScore() != null ? c.getOverallRiskScore().toString() : ""},
                {"高风险数", c.getHighRiskCount() != null ? c.getHighRiskCount().toString() : "0"},
                {"中风险数", c.getMediumRiskCount() != null ? c.getMediumRiskCount().toString() : "0"},
                {"低风险数", c.getLowRiskCount() != null ? c.getLowRiskCount().toString() : "0"},
                {"版本", c.getVersion() != null ? c.getVersion().toString() : "1"},
                {"创建时间", c.getCreatedAt() != null ? c.getCreatedAt().format(DATE_FMT) : ""},
                {"更新时间", c.getUpdatedAt() != null ? c.getUpdatedAt().format(DATE_FMT) : ""},
        };

        for (int i = 0; i < rows.length; i++) {
            Row row = sheet.createRow(i + 1);
            setCell(row, 0, rows[i][0], dataStyle);
            setCell(row, 1, rows[i][1], dataStyle);
        }

        sheet.autoSizeColumn(0);
        sheet.autoSizeColumn(1);
    }

    private void setCell(Row row, int col, String value, CellStyle style) {
        Cell cell = row.createCell(col);
        cell.setCellValue(value != null ? value : "");
        cell.setCellStyle(style);
    }

    private void setCell(Row row, int col, Double value, CellStyle style) {
        Cell cell = row.createCell(col);
        if (value != null) {
            cell.setCellValue(value);
        } else {
            cell.setCellValue("");
        }
        cell.setCellStyle(style);
    }

    private CellStyle createHeaderStyle(Workbook workbook) {
        CellStyle style = workbook.createCellStyle();
        Font font = workbook.createFont();
        font.setBold(true);
        font.setFontHeightInPoints((short) 11);
        style.setFont(font);
        style.setAlignment(HorizontalAlignment.CENTER);
        return style;
    }

    private CellStyle createDataStyle(Workbook workbook) {
        CellStyle style = workbook.createCellStyle();
        style.setAlignment(HorizontalAlignment.LEFT);
        return style;
    }

    private String truncate(String text, int maxLen) {
        if (text == null) return "";
        if (text.length() <= maxLen) return text;
        return text.substring(0, maxLen) + "...";
    }
}
