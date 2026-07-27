package com.erp.accounting.dto;

import java.util.List;

public record ExecutiveSummaryDto(
        String title,
        List<ExecutiveKpiDto> kpis
) {}
