package com.erp.accounting.dto;

import java.math.BigDecimal;
import java.util.List;

public record ReportSectionDto(
        String name,
        List<AccountBalanceDto> lines,
        BigDecimal subtotal
) {}
