package com.erp.config;

import com.erp.accounting.AnalyticAccount;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;

@Entity
@Table(name = "analytic_distribution_models")
@Getter @Setter
public class AnalyticDistributionModel {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false) private String name;
    @ManyToOne @JoinColumn(name = "analytic_account_id") private AnalyticAccount analyticAccount;
    @Column(nullable = false) private BigDecimal percent = new BigDecimal("100");
}
