package com.erp.purchase.dto;

import java.math.BigDecimal;

public record PurchaseLineDto(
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
        String accountName
) {}
