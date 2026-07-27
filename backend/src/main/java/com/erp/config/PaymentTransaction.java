package com.erp.config;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "payment_transactions")
@Getter @Setter
public class PaymentTransaction {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false) private String reference;
    private String provider;
    @Column(nullable = false) private BigDecimal amount = BigDecimal.ZERO;
    @Column(nullable = false) private String state = "DRAFT";
    @Column(name = "partner_name") private String partnerName;
    @Column(name = "transaction_date") private LocalDate transactionDate;
}
