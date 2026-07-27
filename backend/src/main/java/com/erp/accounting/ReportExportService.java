package com.erp.accounting;

import com.erp.accounting.dto.ReportTableDto;
import com.lowagie.text.Document;
import com.lowagie.text.Element;
import com.lowagie.text.Font;
import com.lowagie.text.FontFactory;
import com.lowagie.text.PageSize;
import com.lowagie.text.Paragraph;
import com.lowagie.text.Phrase;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.CellStyle;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.util.List;
import java.util.Locale;

@Service
public class ReportExportService {

    public ResponseEntity<byte[]> export(ReportTableDto table, String format, String filenameBase) {
        String fmt = format == null ? "xlsx" : format.trim().toLowerCase(Locale.ROOT);
        try {
            if ("pdf".equals(fmt)) {
                byte[] bytes = toPdf(table);
                return ResponseEntity.ok()
                        .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filenameBase + ".pdf\"")
                        .contentType(MediaType.APPLICATION_PDF)
                        .body(bytes);
            }
            byte[] bytes = toXlsx(table);
            return ResponseEntity.ok()
                    .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filenameBase + ".xlsx\"")
                    .contentType(MediaType.parseMediaType(
                            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
                    .body(bytes);
        } catch (Exception e) {
            throw new IllegalStateException("Failed to export report: " + e.getMessage(), e);
        }
    }

    public byte[] toXlsx(ReportTableDto table) throws Exception {
        try (Workbook wb = new XSSFWorkbook(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Sheet sheet = wb.createSheet(safeSheetName(table.title()));
            CellStyle headerStyle = wb.createCellStyle();
            org.apache.poi.ss.usermodel.Font bold = wb.createFont();
            bold.setBold(true);
            headerStyle.setFont(bold);

            int r = 0;
            Row titleRow = sheet.createRow(r++);
            titleRow.createCell(0).setCellValue(table.title());

            Row header = sheet.createRow(r++);
            List<String> cols = table.columns();
            for (int c = 0; c < cols.size(); c++) {
                Cell cell = header.createCell(c);
                cell.setCellValue(cols.get(c));
                cell.setCellStyle(headerStyle);
            }

            for (List<String> rowVals : table.rows()) {
                Row row = sheet.createRow(r++);
                for (int c = 0; c < cols.size(); c++) {
                    String v = c < rowVals.size() ? rowVals.get(c) : "";
                    row.createCell(c).setCellValue(v != null ? v : "");
                }
            }

            for (int c = 0; c < cols.size(); c++) {
                sheet.autoSizeColumn(c);
            }
            wb.write(out);
            return out.toByteArray();
        }
    }

    public byte[] toPdf(ReportTableDto table) throws Exception {
        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Document document = new Document(PageSize.A4.rotate(), 24, 24, 24, 24);
            PdfWriter.getInstance(document, out);
            document.open();

            Font titleFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 14);
            Font headerFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 8);
            Font cellFont = FontFactory.getFont(FontFactory.HELVETICA, 7);

            document.add(new Paragraph(table.title(), titleFont));
            document.add(new Paragraph(" "));

            List<String> cols = table.columns();
            PdfPTable pdfTable = new PdfPTable(cols.size());
            pdfTable.setWidthPercentage(100);

            for (String col : cols) {
                PdfPCell cell = new PdfPCell(new Phrase(col, headerFont));
                cell.setBackgroundColor(new Color(240, 240, 240));
                cell.setHorizontalAlignment(Element.ALIGN_LEFT);
                pdfTable.addCell(cell);
            }

            for (List<String> rowVals : table.rows()) {
                for (int c = 0; c < cols.size(); c++) {
                    String v = c < rowVals.size() && rowVals.get(c) != null ? rowVals.get(c) : "";
                    pdfTable.addCell(new Phrase(v, cellFont));
                }
            }

            document.add(pdfTable);
            document.close();
            return out.toByteArray();
        }
    }

    private static String safeSheetName(String title) {
        if (title == null || title.isBlank()) return "Report";
        String s = title.replaceAll("[\\\\/?*\\[\\]]", " ").trim();
        return s.length() > 31 ? s.substring(0, 31) : s;
    }
}
