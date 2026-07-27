package com.erp.accounting;

import com.erp.masterdata.Partner;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

@Entity
@Table(name = "payments")
@Getter
@Setter
public class Payment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "partner_id")
    private Partner partner;

    @ManyToOne
    @JoinColumn(name = "journal_id")
    private Journal journal;

    @Column(nullable = false)
    private BigDecimal amount;

    @Column(name = "payment_date", nullable = false)
    private LocalDate paymentDate = LocalDate.now();

    @Column(name = "payment_type", nullable = false)
    private String paymentType;   // INBOUND, OUTBOUND

    private String memo;

    @Column(nullable = false)
    private String state = "DRAFT"; // DRAFT, IN_PROCESS, PAID

    @Column(name = "payment_method")
    private String paymentMethod = "Manual Payment";

    @Column(name = "bank_account_label")
    private String bankAccountLabel;

    @Column(name = "customer_invoice_id")
    private Long customerInvoiceId;

    @Column(name = "vendor_bill_id")
    private Long vendorBillId;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();
}
