package com.erp.accounting.dto;

import java.math.BigDecimal;

public record AgedLineDto(
        Long partnerId,
        String partnerName,
        String documentName,
        BigDecimal amount,
        long daysOverdue,
        String bucket
) {}
