package com.erp.config;

import com.erp.common.NotFoundException;
import com.erp.masterdata.TaxRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class FiscalPositionTaxMapService {

    private final FiscalPositionTaxMapRepository repository;
    private final FiscalPositionRepository fiscalPositionRepository;
    private final TaxRepository taxRepository;

    public FiscalPositionTaxMapService(FiscalPositionTaxMapRepository repository,
                                         FiscalPositionRepository fiscalPositionRepository,
                                         TaxRepository taxRepository) {
        this.repository = repository;
        this.fiscalPositionRepository = fiscalPositionRepository;
        this.taxRepository = taxRepository;
    }

    @Transactional(readOnly = true)
    public List<FiscalPositionTaxMap> list() {
        return repository.findAll();
    }

    @Transactional
    public FiscalPositionTaxMap save(FiscalPositionTaxMap map) {
        map.setId(null);
        map.setFiscalPosition(fiscalPositionRepository.findById(map.getFiscalPosition().getId())
                .orElseThrow(() -> new NotFoundException("Fiscal position not found")));
        map.setSourceTax(taxRepository.findById(map.getSourceTax().getId())
                .orElseThrow(() -> new NotFoundException("Source tax not found")));
        map.setDestinationTax(taxRepository.findById(map.getDestinationTax().getId())
                .orElseThrow(() -> new NotFoundException("Destination tax not found")));
        return repository.save(map);
    }

    @Transactional
    public void delete(Long id) {
        repository.deleteById(id);
    }
}
