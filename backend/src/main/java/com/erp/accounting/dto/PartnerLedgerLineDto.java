package com.erp.accounting.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

public record PartnerLedgerLineDto(
        Long partnerId,
        String partnerName,
        LocalDate date,
        String entryNumber,
        String accountCode,
        String accountName,
        String label,
        BigDecimal debit,
        BigDecimal credit,
        BigDecimal balance
) {}
