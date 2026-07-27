package com.erp.config;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "horizontal_groups")
@Getter @Setter
public class HorizontalGroup {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false) private String name;
    @Column(name = "report_type", nullable = false) private String reportType = "BALANCE_SHEET";
    private Integer sequence = 10;
    private boolean active = true;
}
