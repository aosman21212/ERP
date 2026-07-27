package com.erp.masterdata.dto;

import java.math.BigDecimal;

public record ProductDto(
        Long id,
        String name,
        String sku,
        BigDecimal salePrice,
        BigDecimal costPrice,
        Long uomId,
        String uomName,
        Long taxId,
        String taxName,
        BigDecimal taxRate
) {}
