package com.erp.accounting.dto;

import java.math.BigDecimal;

public record AnalyticReportLineDto(
        Long analyticAccountId,
        String analyticCode,
        String analyticName,
        BigDecimal amount,
        Long journalEntryLineId
) {}
