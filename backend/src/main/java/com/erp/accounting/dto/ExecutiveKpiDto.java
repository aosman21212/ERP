package com.erp.accounting.dto;

import java.math.BigDecimal;

public record ExecutiveKpiDto(
        String name,
        BigDecimal value,
        String group
) {}
