package com.erp.localization;

import com.erp.accounting.CompanySettings;
import com.erp.common.BadRequestException;
import com.google.zxing.BarcodeFormat;
import com.google.zxing.client.j2se.MatrixToImageWriter;
import com.google.zxing.common.BitMatrix;
import com.google.zxing.qrcode.QRCodeWriter;
import org.springframework.stereotype.Service;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.Base64;

@Service
public class ZatcaPhase1QrService {

    public String generatePngDataUrl(CompanySettings company,
                                     BigDecimal amountTotal,
                                     BigDecimal amountTax,
                                     OffsetDateTime timestamp) {
        String seller = company.getCompanyName() != null ? company.getCompanyName().trim() : "";
        if (seller.length() > 63) {
            seller = seller.substring(0, 63);
        }
        String vat = company.getVat() != null ? company.getVat().trim() : "";
        if (seller.isBlank() || vat.isBlank()) {
            throw new BadRequestException(
                    "Company name and VAT are required to generate the ZATCA Phase 1 QR code");
        }

        OffsetDateTime ts = timestamp != null ? timestamp : OffsetDateTime.now(ZoneOffset.UTC);
        String iso = DateTimeFormatter.ISO_OFFSET_DATE_TIME.format(ts);
        String total = amountTotal.setScale(2, RoundingMode.HALF_UP).toPlainString();
        String tax = amountTax.setScale(2, RoundingMode.HALF_UP).toPlainString();

        byte[] tlv = concat(
                tlv(1, seller),
                tlv(2, vat),
                tlv(3, iso),
                tlv(4, total),
                tlv(5, tax)
        );
        String payload = Base64.getEncoder().encodeToString(tlv);
        try {
            BitMatrix matrix = new QRCodeWriter().encode(payload, BarcodeFormat.QR_CODE, 280, 280);
            BufferedImage image = MatrixToImageWriter.toBufferedImage(matrix);
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            ImageIO.write(image, "PNG", out);
            return "data:image/png;base64," + Base64.getEncoder().encodeToString(out.toByteArray());
        } catch (Exception e) {
            throw new BadRequestException("Failed to generate ZATCA QR code: " + e.getMessage());
        }
    }

    private static byte[] tlv(int tag, String value) {
        byte[] content = value.getBytes(StandardCharsets.UTF_8);
        if (content.length > 255) {
            throw new BadRequestException("ZATCA TLV value too long for tag " + tag);
        }
        byte[] out = new byte[2 + content.length];
        out[0] = (byte) tag;
        out[1] = (byte) content.length;
        System.arraycopy(content, 0, out, 2, content.length);
        return out;
    }

    private static byte[] concat(byte[]... parts) {
        int len = 0;
        for (byte[] p : parts) len += p.length;
        byte[] out = new byte[len];
        int pos = 0;
        for (byte[] p : parts) {
            System.arraycopy(p, 0, out, pos, p.length);
            pos += p.length;
        }
        return out;
    }
}
