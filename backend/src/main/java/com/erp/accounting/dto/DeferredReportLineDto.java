package com.erp.accounting.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

public record DeferredReportLineDto(
        Long id,
        String name,
        String scheduleType,
        LocalDate startDate,
        LocalDate endDate,
        BigDecimal totalAmount,
        BigDecimal recognizedAmount,
        BigDecimal remaining,
        String state
) {}
