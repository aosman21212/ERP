package com.erp.masterdata;

import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.Optional;

public interface ExchangeRateRepository extends JpaRepository<ExchangeRate, Long> {
    Optional<ExchangeRate> findFirstByCurrencyIdAndRateDateLessThanEqualOrderByRateDateDesc(
            Long currencyId, LocalDate date);
}
