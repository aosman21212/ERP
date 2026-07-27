package com.erp.accounting;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface BatchPaymentRepository extends JpaRepository<BatchPayment, Long> {
    List<BatchPayment> findAllByOrderByIdDesc();
}
