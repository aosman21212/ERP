package com.erp.accounting.dto;

import java.math.BigDecimal;

public record AccountBalanceDto(
        Long accountId,
        String code,
        String name,
        String type,
        BigDecimal debit,
        BigDecimal credit,
        BigDecimal balance
) {}
