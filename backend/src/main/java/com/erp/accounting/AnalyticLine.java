package com.erp.accounting;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;

@Entity
@Table(name = "analytic_lines")
@Getter
@Setter
public class AnalyticLine {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "journal_entry_line_id", nullable = false)
    private Long journalEntryLineId;

    @ManyToOne(optional = false)
    @JoinColumn(name = "analytic_account_id")
    private AnalyticAccount analyticAccount;

    @Column(nullable = false)
    private BigDecimal amount = BigDecimal.ZERO;
}
