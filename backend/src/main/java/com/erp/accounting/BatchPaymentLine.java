package com.erp.accounting;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;

@Entity
@Table(name = "batch_payment_lines")
@Getter
@Setter
public class BatchPaymentLine {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(optional = false)
    @JoinColumn(name = "batch_id")
    @JsonIgnore
    private BatchPayment batch;
    @Column(name = "partner_id", nullable = false)
    private Long partnerId;
    @Column(nullable = false)
    private BigDecimal amount = BigDecimal.ZERO;
    @Column(name = "payment_id")
    private Long paymentId;
    @Column(name = "invoice_id")
    private Long invoiceId;
    @Column(name = "bill_id")
    private Long billId;
}
