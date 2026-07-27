package com.erp.config;

import org.springframework.data.jpa.repository.JpaRepository;

public interface PaymentTokenRepository extends JpaRepository<PaymentToken, Long> {}
