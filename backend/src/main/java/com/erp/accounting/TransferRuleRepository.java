package com.erp.accounting;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface TransferRuleRepository extends JpaRepository<TransferRule, Long> {
    List<TransferRule> findByActiveTrue();
}
