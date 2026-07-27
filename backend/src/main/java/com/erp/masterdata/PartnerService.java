package com.erp.masterdata;

import com.erp.accounting.AccountRepository;
import com.erp.cache.RedisCacheConfig;
import com.erp.common.list.ListQueryParams;
import com.erp.common.list.ListQueryService;
import com.erp.common.list.ListResult;
import com.erp.common.NotFoundException;
import com.erp.config.FiscalPositionRepository;
import com.erp.config.PaymentTermRepository;
import com.erp.masterdata.dto.PartnerBankAccountDto;
import com.erp.masterdata.dto.PartnerContactDto;
import com.erp.masterdata.dto.PartnerDto;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class PartnerService {

    private final PartnerRepository repository;
    private final PaymentTermRepository paymentTermRepository;
    private final FiscalPositionRepository fiscalPositionRepository;
    private final AccountRepository accountRepository;
    private final ListQueryService listQueryService;

    public PartnerService(PartnerRepository repository,
                          PaymentTermRepository paymentTermRepository,
                          FiscalPositionRepository fiscalPositionRepository,
                          AccountRepository accountRepository,
                          ListQueryService listQueryService) {
        this.repository = repository;
        this.paymentTermRepository = paymentTermRepository;
        this.fiscalPositionRepository = fiscalPositionRepository;
        this.accountRepository = accountRepository;
        this.listQueryService = listQueryService;
    }

    @Cacheable(cacheNames = RedisCacheConfig.PARTNERS, key = "#type == null ? 'all' : #type")
    @Transactional(readOnly = true)
    public List<PartnerDto> list(String type) {
        List<Partner> partners = switch (type == null ? "all" : type) {
            case "customer" -> repository.findByCustomerTrue();
            case "vendor" -> repository.findByVendorTrue();
            default -> repository.findAll();
        };
        return partners.stream().map(this::toDto).collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public ListResult<PartnerDto> list(String type, ListQueryParams query) {
        List<PartnerDto> all = list(type);
        return listQueryService.filterDtos(
                all,
                query,
                List.of("name", "email", "phone", "city", "vat", "country")
        );
    }

    @Cacheable(cacheNames = RedisCacheConfig.PARTNERS, key = "'id:' + #id")
    @Transactional(readOnly = true)
    public PartnerDto get(Long id) {
        return toDto(find(id));
    }

    @CacheEvict(cacheNames = RedisCacheConfig.PARTNERS, allEntries = true)
    @Transactional
    public PartnerDto create(PartnerDto dto) {
        Partner p = new Partner();
        apply(p, dto);
        return toDto(repository.save(p));
    }

    @CacheEvict(cacheNames = RedisCacheConfig.PARTNERS, allEntries = true)
    @Transactional
    public PartnerDto update(Long id, PartnerDto dto) {
        Partner p = find(id);
        apply(p, dto);
        p.setUpdatedAt(Instant.now());
        return toDto(repository.save(p));
    }

    @CacheEvict(cacheNames = RedisCacheConfig.PARTNERS, allEntries = true)
    @Transactional
    public void delete(Long id) {
        if (!repository.existsById(id)) {
            throw new NotFoundException("Partner not found: " + id);
        }
        repository.deleteById(id);
    }

    public Partner find(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new NotFoundException("Partner not found: " + id));
    }

    private void apply(Partner p, PartnerDto dto) {
        if (dto.name() != null) p.setName(dto.name());
        if (dto.company() != null) p.setCompany(dto.company());
        p.setCustomer(dto.customer());
        p.setVendor(dto.vendor());
        if (dto.englishName() != null) p.setEnglishName(dto.englishName());
        if (dto.email() != null) p.setEmail(dto.email());
        if (dto.phone() != null) p.setPhone(dto.phone());
        if (dto.mobile() != null) p.setMobile(dto.mobile());
        if (dto.website() != null) p.setWebsite(dto.website());
        if (dto.address() != null) p.setAddress(dto.address());
        if (dto.street() != null) p.setStreet(dto.street());
        if (dto.neighborhood() != null) p.setNeighborhood(dto.neighborhood());
        if (dto.city() != null) p.setCity(dto.city());
        if (dto.state() != null) p.setState(dto.state());
        if (dto.zip() != null) p.setZip(dto.zip());
        if (dto.country() != null) p.setCountry(dto.country());
        if (dto.buildingNumber() != null) p.setBuildingNumber(dto.buildingNumber());
        if (dto.plotIdentification() != null) p.setPlotIdentification(dto.plotIdentification());
        if (dto.commercialRegistration() != null) p.setCommercialRegistration(dto.commercialRegistration());
        if (dto.vat() != null) p.setVat(dto.vat());
        if (dto.language() != null) p.setLanguage(dto.language());
        if (dto.tags() != null) p.setTags(dto.tags());
        if (dto.partnerRevenueType() != null) p.setPartnerRevenueType(dto.partnerRevenueType());
        if (dto.salesperson() != null) p.setSalesperson(dto.salesperson());
        if (dto.salesTeam() != null) p.setSalesTeam(dto.salesTeam());
        if (dto.pricelist() != null) p.setPricelist(dto.pricelist());
        if (dto.buyer() != null) p.setBuyer(dto.buyer());
        if (dto.receiptReminder() != null) p.setReceiptReminder(dto.receiptReminder());
        if (dto.supplierCurrency() != null) p.setSupplierCurrency(dto.supplierCurrency());
        if (dto.creditLimit() != null) p.setCreditLimit(dto.creditLimit());
        if (dto.companyId() != null) p.setCompanyId(dto.companyId());
        if (dto.reference() != null) p.setReference(dto.reference());
        if (dto.companyName() != null) p.setCompanyName(dto.companyName());
        if (dto.industry() != null) p.setIndustry(dto.industry());
        if (dto.customerLocation() != null) p.setCustomerLocation(dto.customerLocation());
        if (dto.supplierLocation() != null) p.setSupplierLocation(dto.supplierLocation());
        if (dto.einvoiceFormat() != null) p.setEinvoiceFormat(dto.einvoiceFormat());
        if (dto.notes() != null) p.setNotes(dto.notes());
        if (dto.saleOrderWarning() != null) p.setSaleOrderWarning(dto.saleOrderWarning());

        // Keep legacy address in sync for older screens
        if (dto.street() != null) {
            p.setAddress(dto.street());
        }

        if (dto.paymentTermId() != null) {
            p.setPaymentTerm(paymentTermRepository.findById(dto.paymentTermId())
                    .orElseThrow(() -> new NotFoundException("Payment term not found")));
        } else {
            p.setPaymentTerm(null);
        }

        if (dto.purchasePaymentTermId() != null) {
            p.setPurchasePaymentTerm(paymentTermRepository.findById(dto.purchasePaymentTermId())
                    .orElseThrow(() -> new NotFoundException("Purchase payment term not found")));
        } else {
            p.setPurchasePaymentTerm(null);
        }

        if (dto.fiscalPositionId() != null) {
            p.setFiscalPosition(fiscalPositionRepository.findById(dto.fiscalPositionId())
                    .orElseThrow(() -> new NotFoundException("Fiscal position not found")));
        } else {
            p.setFiscalPosition(null);
        }

        if (dto.accountReceivableId() != null) {
            p.setAccountReceivable(accountRepository.findById(dto.accountReceivableId())
                    .orElseThrow(() -> new NotFoundException("Receivable account not found")));
        } else {
            p.setAccountReceivable(null);
        }

        if (dto.accountPayableId() != null) {
            p.setAccountPayable(accountRepository.findById(dto.accountPayableId())
                    .orElseThrow(() -> new NotFoundException("Payable account not found")));
        } else {
            p.setAccountPayable(null);
        }

        if (dto.contacts() != null) {
            p.getContacts().clear();
            for (PartnerContactDto c : dto.contacts()) {
                if (c.name() == null || c.name().isBlank()) continue;
                PartnerContact contact = new PartnerContact();
                contact.setName(c.name());
                contact.setType(c.type() != null ? c.type() : "Contact");
                contact.setEmail(c.email());
                contact.setPhone(c.phone());
                contact.setStreet(c.street());
                contact.setCity(c.city());
                p.addContact(contact);
            }
        }

        if (dto.bankAccounts() != null) {
            p.getBankAccounts().clear();
            for (PartnerBankAccountDto b : dto.bankAccounts()) {
                if (b.accountNumber() == null || b.accountNumber().isBlank()) continue;
                PartnerBankAccount bank = new PartnerBankAccount();
                bank.setAccountNumber(b.accountNumber());
                bank.setBankName(b.bankName());
                bank.setSendMoney(b.sendMoney() != null && b.sendMoney());
                p.addBankAccount(bank);
            }
        }
    }

    private PartnerDto toDto(Partner p) {
        List<PartnerContactDto> contacts = p.getContacts().stream()
                .map(c -> new PartnerContactDto(c.getId(), c.getName(), c.getType(),
                        c.getEmail(), c.getPhone(), c.getStreet(), c.getCity()))
                .collect(Collectors.toList());
        List<PartnerBankAccountDto> banks = p.getBankAccounts().stream()
                .map(b -> new PartnerBankAccountDto(b.getId(), b.getAccountNumber(),
                        b.getBankName(), b.isSendMoney()))
                .collect(Collectors.toList());
        return new PartnerDto(
                p.getId(), p.getName(), p.isCompany(), p.isCustomer(), p.isVendor(),
                p.getEnglishName(), p.getEmail(), p.getPhone(), p.getMobile(), p.getWebsite(),
                p.getAddress(), p.getStreet(), p.getNeighborhood(), p.getCity(), p.getState(),
                p.getZip(), p.getCountry(), p.getBuildingNumber(), p.getPlotIdentification(),
                p.getCommercialRegistration(), p.getVat(), p.getLanguage(), p.getTags(),
                p.getPartnerRevenueType(), p.getSalesperson(), p.getSalesTeam(),
                p.getPaymentTerm() != null ? p.getPaymentTerm().getId() : null,
                p.getPaymentTerm() != null ? p.getPaymentTerm().getName() : null,
                p.getPricelist(), p.getBuyer(),
                p.getPurchasePaymentTerm() != null ? p.getPurchasePaymentTerm().getId() : null,
                p.getPurchasePaymentTerm() != null ? p.getPurchasePaymentTerm().getName() : null,
                p.isReceiptReminder(), p.getSupplierCurrency(),
                p.getFiscalPosition() != null ? p.getFiscalPosition().getId() : null,
                p.getFiscalPosition() != null ? p.getFiscalPosition().getName() : null,
                p.getCreditLimit() != null ? p.getCreditLimit() : BigDecimal.ZERO,
                p.getCompanyId(), p.getReference(), p.getCompanyName(), p.getIndustry(),
                p.getCustomerLocation(), p.getSupplierLocation(), p.getEinvoiceFormat(),
                p.getAccountReceivable() != null ? p.getAccountReceivable().getId() : null,
                p.getAccountReceivable() != null
                        ? p.getAccountReceivable().getCode() + " " + p.getAccountReceivable().getName() : null,
                p.getAccountPayable() != null ? p.getAccountPayable().getId() : null,
                p.getAccountPayable() != null
                        ? p.getAccountPayable().getCode() + " " + p.getAccountPayable().getName() : null,
                p.getNotes(), p.getSaleOrderWarning(),
                contacts, banks
        );
    }
}
