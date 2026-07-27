package com.erp.config;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;

@Entity
@Table(name = "cash_roundings")
@Getter @Setter
public class CashRounding {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false) private String name;
    @Column(nullable = false) private BigDecimal rounding = new BigDecimal("0.01");
    @Column(nullable = false) private String strategy = "HALF_UP";
}
