package com.erp.masterdata;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "exchange_rates")
@Getter
@Setter
public class ExchangeRate {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(optional = false)
    @JoinColumn(name = "currency_id")
    private Currency currency;
    @Column(name = "rate_date", nullable = false)
    private LocalDate rateDate;
    @Column(nullable = false)
    private BigDecimal rate = BigDecimal.ONE;
}
