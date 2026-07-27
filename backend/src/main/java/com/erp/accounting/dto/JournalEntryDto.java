package com.erp.accounting.dto;

import java.time.LocalDate;
import java.util.List;

public record JournalEntryDto(
        Long id,
        String entryNumber,
        Long journalId,
        String journalName,
        LocalDate entryDate,
        String reference,
        String state,
        List<JournalEntryLineDto> lines
) {}
