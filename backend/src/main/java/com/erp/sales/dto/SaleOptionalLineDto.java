package com.erp.sales.dto;

import java.math.BigDecimal;

public record SaleOptionalLineDto(
        Long id,
        Long productId,
        String productName,
        String description,
        BigDecimal quantity,
        Long uomId,
        String uomName,
        BigDecimal unitPrice,
        BigDecimal discount
) {}
