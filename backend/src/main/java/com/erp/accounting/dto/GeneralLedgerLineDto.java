package com.erp.accounting.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

public record GeneralLedgerLineDto(
        LocalDate entryDate,
        String entryNumber,
        String accountCode,
        String accountName,
        String partnerName,
        String label,
        BigDecimal debit,
        BigDecimal credit,
        BigDecimal balance
) {}
