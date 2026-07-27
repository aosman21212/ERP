package com.erp.accounting.dto;

import java.math.BigDecimal;

public record InvoiceAnalysisLineDto(
        String documentType,
        String state,
        long count,
        BigDecimal amountUntaxed,
        BigDecimal amountTax,
        BigDecimal amountTotal
) {}
