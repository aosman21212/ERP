package com.erp.accounting;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "bank_statement_lines")
@Getter
@Setter
public class BankStatementLine {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(optional = false)
    @JoinColumn(name = "statement_id")
    @JsonIgnore
    private BankStatement statement;
    @Column(name = "line_date", nullable = false)
    private LocalDate lineDate;
    private String label;
    private String reference;
    @Column(nullable = false)
    private BigDecimal amount = BigDecimal.ZERO;
    @Column(name = "partner_name")
    private String partnerName;
    @Column(nullable = false)
    private boolean reconciled = false;
    @Column(name = "journal_entry_line_id")
    private Long journalEntryLineId;
}
