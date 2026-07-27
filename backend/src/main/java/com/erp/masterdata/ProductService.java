package com.erp.masterdata;

import com.erp.common.NotFoundException;
import com.erp.common.list.ListQueryParams;
import com.erp.common.list.ListQueryService;
import com.erp.common.list.ListResult;
import com.erp.cache.RedisCacheConfig;
import com.erp.masterdata.dto.ProductDto;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class ProductService {

    private final ProductRepository repository;
    private final UomRepository uomRepository;
    private final TaxRepository taxRepository;
    private final ListQueryService listQueryService;

    public ProductService(ProductRepository repository, UomRepository uomRepository, TaxRepository taxRepository,
                          ListQueryService listQueryService) {
        this.repository = repository;
        this.uomRepository = uomRepository;
        this.taxRepository = taxRepository;
        this.listQueryService = listQueryService;
    }

    @Cacheable(cacheNames = RedisCacheConfig.PRODUCTS, key = "'all'")
    @Transactional(readOnly = true)
    public List<ProductDto> list() {
        return repository.findAll().stream().map(this::toDto).collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public ListResult<ProductDto> list(ListQueryParams query) {
        return listQueryService.query("Product", repository, query, this::toDto);
    }

    @Cacheable(cacheNames = RedisCacheConfig.PRODUCTS, key = "#id")
    @Transactional(readOnly = true)
    public ProductDto get(Long id) {
        return toDto(find(id));
    }

    @CacheEvict(cacheNames = RedisCacheConfig.PRODUCTS, allEntries = true)
    @Transactional
    public ProductDto create(ProductDto dto) {
        Product p = new Product();
        apply(p, dto);
        return toDto(repository.save(p));
    }

    @CacheEvict(cacheNames = RedisCacheConfig.PRODUCTS, allEntries = true)
    @Transactional
    public ProductDto update(Long id, ProductDto dto) {
        Product p = find(id);
        apply(p, dto);
        p.setUpdatedAt(Instant.now());
        return toDto(repository.save(p));
    }

    @CacheEvict(cacheNames = RedisCacheConfig.PRODUCTS, allEntries = true)
    @Transactional
    public void delete(Long id) {
        if (!repository.existsById(id)) {
            throw new NotFoundException("Product not found: " + id);
        }
        repository.deleteById(id);
    }

    public Product find(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new NotFoundException("Product not found: " + id));
    }

    private void apply(Product p, ProductDto dto) {
        p.setName(dto.name());
        p.setSku(dto.sku());
        p.setSalePrice(dto.salePrice() == null ? BigDecimal.ZERO : dto.salePrice());
        p.setCostPrice(dto.costPrice() == null ? BigDecimal.ZERO : dto.costPrice());
        if (dto.uomId() != null) {
            p.setUom(uomRepository.findById(dto.uomId())
                    .orElseThrow(() -> new NotFoundException("UoM not found: " + dto.uomId())));
        } else {
            p.setUom(null);
        }
        if (dto.taxId() != null) {
            p.setTax(taxRepository.findById(dto.taxId())
                    .orElseThrow(() -> new NotFoundException("Tax not found: " + dto.taxId())));
        } else {
            p.setTax(null);
        }
    }

    private ProductDto toDto(Product p) {
        return new ProductDto(
                p.getId(), p.getName(), p.getSku(), p.getSalePrice(), p.getCostPrice(),
                p.getUom() != null ? p.getUom().getId() : null,
                p.getUom() != null ? p.getUom().getName() : null,
                p.getTax() != null ? p.getTax().getId() : null,
                p.getTax() != null ? p.getTax().getName() : null,
                p.getTax() != null ? p.getTax().getRate() : null
        );
    }
}
