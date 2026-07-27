package com.erp.dev;

import com.erp.cache.RedisCacheConfig;
import com.erp.masterdata.Partner;
import com.erp.masterdata.PartnerRepository;
import com.erp.masterdata.Product;
import com.erp.masterdata.ProductRepository;
import com.erp.masterdata.Tax;
import com.erp.masterdata.TaxRepository;
import com.erp.masterdata.Uom;
import com.erp.masterdata.UomRepository;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

@Service
public class DemoSeedService {

    private final PartnerRepository partnerRepository;
    private final ProductRepository productRepository;
    private final UomRepository uomRepository;
    private final TaxRepository taxRepository;

    public DemoSeedService(PartnerRepository partnerRepository,
                           ProductRepository productRepository,
                           UomRepository uomRepository,
                           TaxRepository taxRepository) {
        this.partnerRepository = partnerRepository;
        this.productRepository = productRepository;
        this.uomRepository = uomRepository;
        this.taxRepository = taxRepository;
    }

    @Transactional
    @CacheEvict(cacheNames = {RedisCacheConfig.PARTNERS, RedisCacheConfig.PRODUCTS}, allEntries = true)
    public void seed() {
        if (partnerRepository.count() == 0) {
            seedPartners();
        }
        if (productRepository.count() == 0) {
            seedProducts();
        }
    }

    private void seedPartners() {
        partnerRepository.saveAll(List.of(
                partner("Acme Retail", true, false, "sales@acme.example", "+1000000001"),
                partner("Globex Corp", true, false, "orders@globex.example", "+1000000002"),
                partner("Initech Supplies", false, true, "ap@initech.example", "+1000000003"),
                partner("Umbrella Wholesale", false, true, "billing@umbrella.example", "+1000000004")
        ));
    }

    private void seedProducts() {
        Uom unit = requireUnitUom();
        Tax vat14 = requireVat14();
        productRepository.saveAll(List.of(
                product("Office Chair", "CHR-001", "120.00", "70.00", unit, vat14),
                product("Standing Desk", "DSK-001", "350.00", "210.00", unit, vat14),
                product("Laptop Stand", "STD-001", "45.00", "22.00", unit, vat14),
                product("Wireless Mouse", "MSE-001", "25.00", "11.00", unit, vat14)
        ));
    }

    private Uom requireUnitUom() {
        return uomRepository.findAll().stream()
                .filter(u -> "UNIT".equals(u.getCode()))
                .findFirst()
                .orElseThrow(() -> new IllegalStateException("UoM UNIT not found - run Flyway migrations"));
    }

    private Tax requireVat14() {
        return taxRepository.findAll().stream()
                .filter(t -> "VAT 14%".equals(t.getName()))
                .findFirst()
                .orElseThrow(() -> new IllegalStateException("Tax VAT 14% not found - run Flyway migrations"));
    }

    private static Partner partner(String name, boolean customer, boolean vendor, String email, String phone) {
        Partner p = new Partner();
        p.setName(name);
        p.setCustomer(customer);
        p.setVendor(vendor);
        p.setEmail(email);
        p.setPhone(phone);
        return p;
    }

    private static Product product(String name, String sku, String sale, String cost, Uom uom, Tax tax) {
        Product p = new Product();
        p.setName(name);
        p.setSku(sku);
        p.setSalePrice(new BigDecimal(sale));
        p.setCostPrice(new BigDecimal(cost));
        p.setUom(uom);
        p.setTax(tax);
        p.setQtyOnHand(BigDecimal.ZERO);
        p.setStorable(true);
        return p;
    }
}
