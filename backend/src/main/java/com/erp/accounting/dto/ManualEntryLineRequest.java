package com.erp.accounting.dto;

import java.math.BigDecimal;

public record ManualEntryLineRequest(
        Long accountId,
        Long partnerId,
        String label,
        BigDecimal debit,
        BigDecimal credit
) {}
