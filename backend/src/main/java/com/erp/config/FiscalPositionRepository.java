package com.erp.config;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface FiscalPositionRepository extends JpaRepository<FiscalPosition, Long> {
    Optional<FiscalPosition> findByName(String name);
}
