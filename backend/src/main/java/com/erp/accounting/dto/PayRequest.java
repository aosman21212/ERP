package com.erp.accounting.dto;

import java.math.BigDecimal;

public record PayRequest(
        BigDecimal amount,   // optional: defaults to the remaining balance
        Long journalId       // optional: defaults to the Bank journal
) {}
