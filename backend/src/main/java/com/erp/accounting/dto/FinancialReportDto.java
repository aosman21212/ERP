package com.erp.accounting.dto;

import java.math.BigDecimal;
import java.util.List;

public record FinancialReportDto(
        String title,
        List<ReportSectionDto> sections,
        BigDecimal total
) {}
