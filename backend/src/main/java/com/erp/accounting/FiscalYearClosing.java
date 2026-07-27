package com.erp.accounting;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.Instant;
import java.time.LocalDate;

@Entity
@Table(name = "fiscal_year_closings")
@Getter
@Setter
public class FiscalYearClosing {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(name = "fiscal_year_end", nullable = false)
    private LocalDate fiscalYearEnd;
    @Column(name = "journal_id")
    private Long journalId;
    @Column(name = "entry_id")
    private Long entryId;
    @Column(name = "closed_at")
    private Instant closedAt;
    @Column(nullable = false)
    private String state = "DRAFT";
}
