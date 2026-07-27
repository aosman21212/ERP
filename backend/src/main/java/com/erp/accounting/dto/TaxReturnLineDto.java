package com.erp.accounting.dto;

import java.math.BigDecimal;

public record TaxReturnLineDto(
        Long taxId,
        String taxName,
        BigDecimal rate,
        BigDecimal baseAmount,
        BigDecimal taxAmount
) {}
