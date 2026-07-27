package com.erp.accounting.dto;

import java.math.BigDecimal;

/** Chart of accounts row with Odoo-style balance and configuration flags. */
public record AccountListDto(
        Long id,
        String code,
        String name,
        String type,
        boolean allowReconciliation,
        boolean deprecated,
        Long defaultTaxId,
        String defaultTaxName,
        Long groupId,
        String groupName,
        BigDecimal balance,
        boolean hasTransactions
) {}
