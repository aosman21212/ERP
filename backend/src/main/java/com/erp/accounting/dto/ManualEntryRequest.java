package com.erp.accounting.dto;

import java.time.LocalDate;
import java.util.List;

public record ManualEntryRequest(
        Long journalId,
        LocalDate entryDate,
        String reference,
        List<ManualEntryLineRequest> lines
) {}
