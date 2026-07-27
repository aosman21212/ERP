package com.erp.documents;

import com.erp.accounting.CompanySettings;
import com.erp.accounting.CompanySettingsRepository;
import com.erp.common.NotFoundException;
import com.erp.purchase.VendorBill;
import com.erp.purchase.VendorBillLine;
import com.erp.purchase.VendorBillRepository;
import com.erp.sales.CustomerInvoice;
import com.erp.sales.CustomerInvoiceLine;
import com.erp.sales.CustomerInvoiceRepository;
import com.lowagie.text.Document;
import com.lowagie.text.Element;
import com.lowagie.text.Font;
import com.lowagie.text.FontFactory;
import com.lowagie.text.Image;
import com.lowagie.text.PageSize;
import com.lowagie.text.Paragraph;
import com.lowagie.text.Phrase;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.util.Base64;
import java.util.List;

@Service
public class DocumentPdfService {

    private final CustomerInvoiceRepository invoiceRepository;
    private final VendorBillRepository billRepository;
    private final CompanySettingsRepository settingsRepository;

    public DocumentPdfService(CustomerInvoiceRepository invoiceRepository,
                              VendorBillRepository billRepository,
                              CompanySettingsRepository settingsRepository) {
        this.invoiceRepository = invoiceRepository;
        this.billRepository = billRepository;
        this.settingsRepository = settingsRepository;
    }

    @Transactional(readOnly = true)
    public ResponseEntity<byte[]> customerInvoicePdf(Long id) {
        CustomerInvoice inv = invoiceRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Invoice not found: " + id));
        try {
            byte[] pdf = buildInvoicePdf(inv);
            String filename = (inv.getName() != null ? inv.getName() : "invoice-" + id) + ".pdf";
            return ResponseEntity.ok()
                    .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
                    .contentType(MediaType.APPLICATION_PDF)
                    .body(pdf);
        } catch (Exception e) {
            throw new IllegalStateException("Failed to generate invoice PDF: " + e.getMessage(), e);
        }
    }

    @Transactional(readOnly = true)
    public ResponseEntity<byte[]> vendorBillPdf(Long id) {
        VendorBill bill = billRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Bill not found: " + id));
        try {
            byte[] pdf = buildBillPdf(bill);
            String filename = (bill.getName() != null ? bill.getName() : "bill-" + id) + ".pdf";
            return ResponseEntity.ok()
                    .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
                    .contentType(MediaType.APPLICATION_PDF)
                    .body(pdf);
        } catch (Exception e) {
            throw new IllegalStateException("Failed to generate bill PDF: " + e.getMessage(), e);
        }
    }

    private byte[] buildInvoicePdf(CustomerInvoice inv) throws Exception {
        CompanySettings company = company();
        String docLabel = "CREDIT_NOTE".equals(inv.getDocumentType()) ? "Credit Note" : "Customer Invoice";

        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Document document = new Document(PageSize.A4, 36, 36, 36, 36);
            PdfWriter.getInstance(document, out);
            document.open();

            Font titleFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 16);
            Font bold = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 10);
            Font normal = FontFactory.getFont(FontFactory.HELVETICA, 9);

            document.add(new Paragraph(companyName(company, inv.getCompanyName()), titleFont));
            if (company.getVat() != null && !company.getVat().isBlank()) {
                document.add(new Paragraph("VAT: " + company.getVat(), normal));
            }
            document.add(new Paragraph(" "));
            document.add(new Paragraph(docLabel + " " + nullSafe(inv.getName()), titleFont));
            document.add(new Paragraph("Date: " + inv.getInvoiceDate(), normal));
            if (inv.getDueDate() != null) {
                document.add(new Paragraph("Due: " + inv.getDueDate(), normal));
            }
            document.add(new Paragraph("Customer: " + inv.getPartner().getName(), bold));
            document.add(new Paragraph("Status: " + inv.getState(), normal));
            document.add(new Paragraph(" "));

            PdfPTable table = lineTable();
            addHeader(table, bold);
            for (CustomerInvoiceLine line : inv.getLines()) {
                addLine(table, normal,
                        line.getDescription() != null ? line.getDescription()
                                : (line.getProduct() != null ? line.getProduct().getName() : ""),
                        line.getQuantity(), line.getUnitPrice(), line.getSubtotal());
            }
            document.add(table);
            document.add(new Paragraph(" "));
            document.add(new Paragraph("Untaxed: " + money(inv.getAmountUntaxed()), normal));
            document.add(new Paragraph("Tax: " + money(inv.getAmountTax()), normal));
            document.add(new Paragraph("Total: " + money(inv.getAmountTotal()), bold));

            embedZatcaQr(document, inv.getZatcaQrBase64());

            document.close();
            return out.toByteArray();
        }
    }

    private byte[] buildBillPdf(VendorBill bill) throws Exception {
        CompanySettings company = company();
        String docLabel = "CREDIT_NOTE".equals(bill.getDocumentType()) ? "Vendor Credit Note" : "Vendor Bill";

        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Document document = new Document(PageSize.A4, 36, 36, 36, 36);
            PdfWriter.getInstance(document, out);
            document.open();

            Font titleFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 16);
            Font bold = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 10);
            Font normal = FontFactory.getFont(FontFactory.HELVETICA, 9);

            document.add(new Paragraph(companyName(company, bill.getCompanyName()), titleFont));
            document.add(new Paragraph(" "));
            document.add(new Paragraph(docLabel + " " + nullSafe(bill.getName()), titleFont));
            document.add(new Paragraph("Date: " + bill.getBillDate(), normal));
            if (bill.getDueDate() != null) {
                document.add(new Paragraph("Due: " + bill.getDueDate(), normal));
            }
            document.add(new Paragraph("Vendor: " + bill.getPartner().getName(), bold));
            document.add(new Paragraph("Status: " + bill.getState(), normal));
            document.add(new Paragraph(" "));

            PdfPTable table = lineTable();
            addHeader(table, bold);
            for (VendorBillLine line : bill.getLines()) {
                addLine(table, normal,
                        line.getDescription() != null ? line.getDescription()
                                : (line.getProduct() != null ? line.getProduct().getName() : ""),
                        line.getQuantity(), line.getUnitPrice(), line.getSubtotal());
            }
            document.add(table);
            document.add(new Paragraph(" "));
            document.add(new Paragraph("Untaxed: " + money(bill.getAmountUntaxed()), normal));
            document.add(new Paragraph("Tax: " + money(bill.getAmountTax()), normal));
            document.add(new Paragraph("Total: " + money(bill.getAmountTotal()), bold));

            document.close();
            return out.toByteArray();
        }
    }

    private void embedZatcaQr(Document document, String zatcaQrBase64) throws Exception {
        if (zatcaQrBase64 == null || zatcaQrBase64.isBlank()) return;
        String data = zatcaQrBase64.trim();
        if (data.contains(",")) {
            data = data.substring(data.indexOf(',') + 1);
        }
        byte[] imageBytes = Base64.getDecoder().decode(data);
        Image img = Image.getInstance(imageBytes);
        img.scaleAbsolute(120, 120);
        document.add(new Paragraph(" "));
        document.add(new Paragraph("ZATCA QR", FontFactory.getFont(FontFactory.HELVETICA_BOLD, 10)));
        document.add(img);
    }

    private PdfPTable lineTable() {
        PdfPTable table = new PdfPTable(4);
        table.setWidthPercentage(100);
        try {
            table.setWidths(new float[]{3.5f, 1f, 1.2f, 1.2f});
        } catch (Exception ignored) {
            /* keep equal widths */
        }
        return table;
    }

    private void addHeader(PdfPTable table, Font bold) {
        for (String h : List.of("Description", "Qty", "Unit Price", "Subtotal")) {
            PdfPCell cell = new PdfPCell(new Phrase(h, bold));
            cell.setBackgroundColor(new Color(240, 240, 240));
            cell.setHorizontalAlignment(Element.ALIGN_LEFT);
            table.addCell(cell);
        }
    }

    private void addLine(PdfPTable table, Font font, String desc, BigDecimal qty, BigDecimal price, BigDecimal sub) {
        table.addCell(new Phrase(nullSafe(desc), font));
        table.addCell(new Phrase(money(qty), font));
        table.addCell(new Phrase(money(price), font));
        table.addCell(new Phrase(money(sub), font));
    }

    private CompanySettings company() {
        return settingsRepository.findAll().stream().findFirst().orElseGet(CompanySettings::new);
    }

    private static String companyName(CompanySettings company, String fallback) {
        if (company.getCompanyName() != null && !company.getCompanyName().isBlank()) {
            return company.getCompanyName();
        }
        return fallback != null ? fallback : "Company";
    }

    private static String money(BigDecimal v) {
        return v == null ? "0.00" : v.toPlainString();
    }

    private static String nullSafe(String v) {
        return v == null ? "" : v;
    }
}
