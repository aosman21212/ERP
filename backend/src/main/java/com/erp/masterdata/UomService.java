package com.erp.masterdata;

import com.erp.cache.RedisCacheConfig;
import com.erp.common.NotFoundException;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class UomService {

    private final UomRepository repository;

    public UomService(UomRepository repository) {
        this.repository = repository;
    }

    @Cacheable(cacheNames = RedisCacheConfig.UOMS, key = "'all'")
    @Transactional(readOnly = true)
    public List<Uom> list() {
        return repository.findAll();
    }

    @CacheEvict(cacheNames = RedisCacheConfig.UOMS, allEntries = true)
    @Transactional
    public Uom create(Uom uom) {
        uom.setId(null);
        return repository.save(uom);
    }

    @CacheEvict(cacheNames = RedisCacheConfig.UOMS, allEntries = true)
    @Transactional
    public Uom update(Long id, Uom uom) {
        Uom existing = repository.findById(id)
                .orElseThrow(() -> new NotFoundException("UoM not found: " + id));
        existing.setName(uom.getName());
        existing.setCode(uom.getCode());
        return repository.save(existing);
    }

    @CacheEvict(cacheNames = RedisCacheConfig.UOMS, allEntries = true)
    @Transactional
    public void delete(Long id) {
        repository.deleteById(id);
    }
}
