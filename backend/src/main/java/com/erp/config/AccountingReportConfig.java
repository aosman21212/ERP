package com.erp.config;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "accounting_report_configs")
@Getter @Setter
public class AccountingReportConfig {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false) private String name;
    @Column(name = "report_type", nullable = false) private String reportType;
    private boolean active = true;
    private String note;
}
