package com.erp.accounting.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

public record DepreciationScheduleLineDto(
        Long assetId,
        String assetName,
        String category,
        LocalDate acquisitionDate,
        BigDecimal purchaseValue,
        BigDecimal salvageValue,
        BigDecimal accumulatedDepreciation,
        BigDecimal bookValue,
        String method,
        String state
) {}
