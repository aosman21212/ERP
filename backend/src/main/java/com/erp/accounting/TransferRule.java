package com.erp.accounting;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;

@Entity
@Table(name = "transfer_rules")
@Getter
@Setter
public class TransferRule {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    @ManyToOne(optional = false)
    @JoinColumn(name = "journal_id")
    private Journal journal;

    @ManyToOne(optional = false)
    @JoinColumn(name = "source_account_id")
    private Account sourceAccount;

    @ManyToOne(optional = false)
    @JoinColumn(name = "dest_account_id")
    private Account destAccount;

    private BigDecimal amount;

    private BigDecimal percent;

    @Column(nullable = false)
    private boolean active = true;

    @Column(nullable = false)
    private String frequency = "MANUAL";
}
