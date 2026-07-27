package com.erp.config;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface FiscalPositionTaxMapRepository extends JpaRepository<FiscalPositionTaxMap, Long> {
    List<FiscalPositionTaxMap> findByFiscalPositionId(Long fiscalPositionId);

    Optional<FiscalPositionTaxMap> findByFiscalPositionIdAndSourceTaxId(Long fiscalPositionId, Long sourceTaxId);
}
