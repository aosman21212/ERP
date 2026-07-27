package com.erp.masterdata;

import com.erp.cache.RedisCacheConfig;
import com.erp.common.NotFoundException;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class TaxService {

    private final TaxRepository repository;

    public TaxService(TaxRepository repository) {
        this.repository = repository;
    }

    @Cacheable(cacheNames = RedisCacheConfig.TAXES, key = "'all'")
    @Transactional(readOnly = true)
    public List<Tax> list() {
        return repository.findAll();
    }

    @CacheEvict(cacheNames = RedisCacheConfig.TAXES, allEntries = true)
    @Transactional
    public Tax create(Tax tax) {
        tax.setId(null);
        return repository.save(tax);
    }

    @CacheEvict(cacheNames = RedisCacheConfig.TAXES, allEntries = true)
    @Transactional
    public Tax update(Long id, Tax tax) {
        Tax existing = repository.findById(id)
                .orElseThrow(() -> new NotFoundException("Tax not found: " + id));
        existing.setName(tax.getName());
        existing.setRate(tax.getRate());
        return repository.save(existing);
    }

    @CacheEvict(cacheNames = RedisCacheConfig.TAXES, allEntries = true)
    @Transactional
    public void delete(Long id) {
        repository.deleteById(id);
    }
}
