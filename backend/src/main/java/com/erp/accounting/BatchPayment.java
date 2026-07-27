package com.erp.accounting;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "batch_payments")
@Getter
@Setter
public class BatchPayment {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String name;
    @ManyToOne
    @JoinColumn(name = "journal_id")
    private Journal journal;
    @Column(name = "payment_date", nullable = false)
    private LocalDate paymentDate;
    @Column(name = "payment_type", nullable = false)
    private String paymentType;
    @Column(nullable = false)
    private String state = "DRAFT";
    @Column(name = "amount_total", nullable = false)
    private BigDecimal amountTotal = BigDecimal.ZERO;
    @OneToMany(mappedBy = "batch", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<BatchPaymentLine> lines = new ArrayList<>();
}
