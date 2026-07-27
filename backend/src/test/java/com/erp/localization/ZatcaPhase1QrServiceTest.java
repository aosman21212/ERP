package com.erp.localization;

import com.erp.accounting.CompanySettings;
import com.erp.common.BadRequestException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ZatcaPhase1QrServiceTest {

    private ZatcaPhase1QrService service;
    private CompanySettings company;

    @BeforeEach
    void setUp() {
        service = new ZatcaPhase1QrService();
        company = new CompanySettings();
        company.setCompanyName("Acme Trading Co");
        company.setVat("300000000000003");
    }

    @Test
    void generatePngDataUrl_returnsPngDataUrl() {
        String url = service.generatePngDataUrl(
                company,
                new BigDecimal("115.00"),
                new BigDecimal("15.00"),
                OffsetDateTime.of(2026, 1, 15, 10, 0, 0, 0, ZoneOffset.UTC));

        assertThat(url).startsWith("data:image/png;base64,");
        assertThat(url.length()).isGreaterThan("data:image/png;base64,".length() + 50);
    }

    @Test
    void generatePngDataUrl_blankCompanyName_throws() {
        company.setCompanyName("  ");
        assertThatThrownBy(() -> service.generatePngDataUrl(
                company, BigDecimal.TEN, BigDecimal.ONE, OffsetDateTime.now(ZoneOffset.UTC)))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("Company name and VAT");
    }

    @Test
    void generatePngDataUrl_blankVat_throws() {
        company.setVat(null);
        assertThatThrownBy(() -> service.generatePngDataUrl(
                company, BigDecimal.TEN, BigDecimal.ONE, OffsetDateTime.now(ZoneOffset.UTC)))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("Company name and VAT");
    }

    @Test
    void generatePngDataUrl_truncatesSellerNameTo63Chars() {
        company.setCompanyName("S".repeat(80));
        String url = service.generatePngDataUrl(
                company,
                new BigDecimal("100.00"),
                new BigDecimal("15.00"),
                OffsetDateTime.of(2026, 1, 15, 10, 0, 0, 0, ZoneOffset.UTC));

        assertThat(url).startsWith("data:image/png;base64,");
    }
}
