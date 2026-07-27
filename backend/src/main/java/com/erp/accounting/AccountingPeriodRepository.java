package com.erp.accounting;

import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface AccountingPeriodRepository extends JpaRepository<AccountingPeriod, Long> {
    List<AccountingPeriod> findAllByOrderByDateFromAsc();

    Optional<AccountingPeriod> findFirstByStateAndDateFromLessThanEqualAndDateToGreaterThanEqual(
            String state, LocalDate from, LocalDate to);
}
