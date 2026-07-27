package com.erp.accounting;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "deferred_schedules")
@Getter
@Setter
public class DeferredSchedule {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false)
    private String name;
    @Column(name = "schedule_type", nullable = false)
    private String scheduleType;
    @Column(name = "start_date", nullable = false)
    private LocalDate startDate;
    @Column(name = "end_date", nullable = false)
    private LocalDate endDate;
    @Column(name = "total_amount", nullable = false)
    private BigDecimal totalAmount;
    @Column(name = "source_account_id")
    private Long sourceAccountId;
    @Column(name = "dest_account_id")
    private Long destAccountId;
    @Column(name = "journal_id")
    private Long journalId;
    @Column(name = "partner_id")
    private Long partnerId;
    @Column(nullable = false)
    private String state = "DRAFT";
    @Column(name = "recognized_amount", nullable = false)
    private BigDecimal recognizedAmount = BigDecimal.ZERO;
}
