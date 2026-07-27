package com.erp.accounting;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "bank_statements")
@Getter
@Setter
public class BankStatement {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(optional = false)
    @JoinColumn(name = "journal_id")
    private Journal journal;
    @Column(nullable = false)
    private String name;
    @Column(name = "statement_date", nullable = false)
    private LocalDate statementDate;
    @Column(name = "balance_start", nullable = false)
    private BigDecimal balanceStart = BigDecimal.ZERO;
    @Column(name = "balance_end")
    private BigDecimal balanceEnd;
    @Column(nullable = false)
    private String state = "OPEN";
    @OneToMany(mappedBy = "statement", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<BankStatementLine> lines = new ArrayList<>();
}
