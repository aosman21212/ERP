package com.erp.accounting.dto;

import java.math.BigDecimal;

public record BudgetVsActualLineDto(
        Long accountId,
        String accountCode,
        String accountName,
        BigDecimal planned,
        BigDecimal actual,
        BigDecimal variance
) {}
