package com.erp.purchase.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record PurchaseOrderDto(
        Long id,
        String name,
        Long partnerId,
        String partnerName,
        LocalDate orderDate,
        String state,
        BigDecimal amountUntaxed,
        BigDecimal amountTax,
        BigDecimal amountTotal,
        List<PurchaseLineDto> lines
) {}
