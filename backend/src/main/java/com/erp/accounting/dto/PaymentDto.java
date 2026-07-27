package com.erp.accounting.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

public record PaymentDto(
        Long id,
        Long partnerId,
        String partnerName,
        Long journalId,
        String journalName,
        BigDecimal amount,
        LocalDate paymentDate,
        String paymentType,
        String memo,
        Long customerInvoiceId,
        Long vendorBillId,
        Long reconcileAgainstEntryId,
        String state,
        String paymentMethod,
        String bankAccountLabel,
        Boolean draft
) {
    public PaymentDto(
            Long id,
            Long partnerId,
            String partnerName,
            Long journalId,
            String journalName,
            BigDecimal amount,
            LocalDate paymentDate,
            String paymentType,
            String memo,
            Long customerInvoiceId,
            Long vendorBillId) {
        this(id, partnerId, partnerName, journalId, journalName, amount, paymentDate, paymentType, memo,
                customerInvoiceId, vendorBillId, null, null, null, null, null);
    }

    public PaymentDto(
            Long id,
            Long partnerId,
            String partnerName,
            Long journalId,
            String journalName,
            BigDecimal amount,
            LocalDate paymentDate,
            String paymentType,
            String memo,
            Long customerInvoiceId,
            Long vendorBillId,
            Long reconcileAgainstEntryId) {
        this(id, partnerId, partnerName, journalId, journalName, amount, paymentDate, paymentType, memo,
                customerInvoiceId, vendorBillId, reconcileAgainstEntryId, null, null, null, null);
    }
}
