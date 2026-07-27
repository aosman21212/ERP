package com.erp.accounting.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

public record JournalEntryLineDto(
        Long id,
        Long accountId,
        String accountCode,
        String accountName,
        Long partnerId,
        String partnerName,
        String label,
        BigDecimal debit,
        BigDecimal credit,
        Boolean reconciled,
        BigDecimal amountResidual,
        Long entryId,
        String entryNumber,
        LocalDate entryDate,
        String journalName
) {}
