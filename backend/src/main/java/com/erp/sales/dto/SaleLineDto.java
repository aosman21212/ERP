package com.erp.sales.dto;

import java.math.BigDecimal;

public record SaleLineDto(
        Long id,
        Long productId,
        String productName,
        String description,
        BigDecimal quantity,
        BigDecimal unitPrice,
        Long taxId,
        BigDecimal taxRate,
        BigDecimal subtotal,
        Long accountId,
        String accountCode,
        String accountName,
        Long uomId,
        String uomName,
        BigDecimal discount
) {}
