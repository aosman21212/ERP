package com.erp.accounting;

import com.erp.accounting.dto.*;
import com.erp.cache.RedisCacheConfig;
import com.erp.common.BadRequestException;
import com.erp.common.NotFoundException;
import com.erp.config.AssetModel;
import com.erp.config.AssetModelRepository;
import com.erp.config.BankAccountRepository;
import com.erp.config.PaymentProvider;
import com.erp.config.PaymentProviderRepository;
import com.erp.masterdata.Currency;
import com.erp.masterdata.CurrencyRepository;
import com.erp.masterdata.Partner;
import com.erp.masterdata.PartnerRepository;
import com.erp.masterdata.TaxRepository;
import com.erp.sales.CustomerInvoiceRepository;
import org.hibernate.Hibernate;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class AccountingExtendedService {

    private final CompanySettingsRepository settingsRepository;
    private final JournalRepository journalRepository;
    private final JournalEntryLineRepository lineRepository;
    private final AccountRepository accountRepository;
    private final PartnerRepository partnerRepository;
    private final AnalyticAccountRepository analyticAccountRepository;
    private final AnalyticLineRepository analyticLineRepository;
    private final BudgetRepository budgetRepository;
    private final AssetRepository assetRepository;
    private final TransferRuleRepository transferRuleRepository;
    private final AssetModelRepository assetModelRepository;
    private final AccountingService accountingService;
    private final BankAccountRepository bankAccountRepository;
    private final TaxRepository taxRepository;
    private final CustomerInvoiceRepository customerInvoiceRepository;
    private final PaymentProviderRepository paymentProviderRepository;
    private final CurrencyRepository currencyRepository;

    public AccountingExtendedService(CompanySettingsRepository settingsRepository,
                                     JournalRepository journalRepository,
                                     JournalEntryLineRepository lineRepository,
                                     AccountRepository accountRepository,
                                     PartnerRepository partnerRepository,
                                     AnalyticAccountRepository analyticAccountRepository,
                                     AnalyticLineRepository analyticLineRepository,
                                     BudgetRepository budgetRepository,
                                     AssetRepository assetRepository,
                                     TransferRuleRepository transferRuleRepository,
                                     AssetModelRepository assetModelRepository,
                                     AccountingService accountingService,
                                     BankAccountRepository bankAccountRepository,
                                     TaxRepository taxRepository,
                                     CustomerInvoiceRepository customerInvoiceRepository,
                                     PaymentProviderRepository paymentProviderRepository,
                                     CurrencyRepository currencyRepository) {
        this.settingsRepository = settingsRepository;
        this.journalRepository = journalRepository;
        this.lineRepository = lineRepository;
        this.accountRepository = accountRepository;
        this.partnerRepository = partnerRepository;
        this.analyticAccountRepository = analyticAccountRepository;
        this.analyticLineRepository = analyticLineRepository;
        this.budgetRepository = budgetRepository;
        this.assetRepository = assetRepository;
        this.transferRuleRepository = transferRuleRepository;
        this.assetModelRepository = assetModelRepository;
        this.accountingService = accountingService;
        this.bankAccountRepository = bankAccountRepository;
        this.taxRepository = taxRepository;
        this.customerInvoiceRepository = customerInvoiceRepository;
        this.paymentProviderRepository = paymentProviderRepository;
        this.currencyRepository = currencyRepository;
    }

    // ----- Company settings / Get started -----

    @Transactional(readOnly = true)
    public CompanySettingsDto getSettings() {
        return toDto(settings());
    }

    @Transactional
    public CompanySettingsDto updateSettings(CompanySettingsDto dto) {
        CompanySettings s = settings();
        // Lock dates always applied (including clear to null from lock-dates page)
        s.setLockDate(dto.lockDate());
        s.setAdviserLockDate(dto.adviserLockDate());
        if (dto.fiscalYearStart() != null) s.setFiscalYearStart(dto.fiscalYearStart());
        if (dto.fiscalYearEnd() != null) s.setFiscalYearEnd(dto.fiscalYearEnd());
        if (dto.taxReturnPeriodicity() != null) s.setTaxReturnPeriodicity(dto.taxReturnPeriodicity());
        if (dto.companyName() != null) s.setCompanyName(dto.companyName());
        if (dto.street() != null) s.setStreet(dto.street());
        if (dto.city() != null) s.setCity(dto.city());
        if (dto.zip() != null) s.setZip(dto.zip());
        if (dto.country() != null) s.setCountry(dto.country());
        if (dto.phone() != null) s.setPhone(dto.phone());
        if (dto.email() != null) s.setEmail(dto.email());
        if (dto.website() != null) s.setWebsite(dto.website());
        if (dto.vat() != null) s.setVat(dto.vat());
        if (dto.district() != null) s.setDistrict(dto.district());
        if (dto.buildingNumber() != null) s.setBuildingNumber(dto.buildingNumber());
        if (dto.plotIdentification() != null) s.setPlotIdentification(dto.plotIdentification());
        if (dto.commercialRegistration() != null) s.setCommercialRegistration(dto.commercialRegistration());
        if (dto.identificationScheme() != null) s.setIdentificationScheme(dto.identificationScheme());
        if (dto.fiscalLocalizationPackage() != null) {
            s.setFiscalLocalizationPackage(dto.fiscalLocalizationPackage());
        }
        if (dto.currencyId() != null) {
            Currency currency = currencyRepository.findById(dto.currencyId())
                    .orElseThrow(() -> new NotFoundException("Currency not found"));
            s.setCurrency(currency);
        }
        if (dto.logoUrl() != null) s.setLogoUrl(dto.logoUrl());
        if (dto.documentPrimaryColor() != null) s.setDocumentPrimaryColor(dto.documentPrimaryColor());
        if (dto.documentFooter() != null) s.setDocumentFooter(dto.documentFooter());
        if (dto.termsUrl() != null) s.setTermsUrl(dto.termsUrl());
        if (dto.accountingOnboardingDismissed() != null) {
            s.setAccountingOnboardingDismissed(dto.accountingOnboardingDismissed());
        }
        if (dto.invoicingOnboardingDismissed() != null) {
            s.setInvoicingOnboardingDismissed(dto.invoicingOnboardingDismissed());
        }
        if (dto.openingBalancesSet() != null) {
            s.setOpeningBalancesSet(dto.openingBalancesSet());
        }
        s.setUpdatedAt(Instant.now());
        return toDto(settingsRepository.save(s));
    }

    @Transactional
    public CompanySettingsDto dismissAccountingOnboarding() {
        CompanySettings s = settings();
        s.setAccountingOnboardingDismissed(true);
        s.setUpdatedAt(Instant.now());
        return toDto(settingsRepository.save(s));
    }

    @Transactional
    public CompanySettingsDto dismissInvoicingOnboarding() {
        CompanySettings s = settings();
        s.setInvoicingOnboardingDismissed(true);
        s.setUpdatedAt(Instant.now());
        return toDto(settingsRepository.save(s));
    }

    @Transactional(readOnly = true)
    public OnboardingStatusDto getOnboardingStatus() {
        CompanySettings s = settings();
        boolean fiscal = s.getFiscalYearStart() != null && s.getFiscalYearEnd() != null;
        boolean bank = bankAccountRepository.count() > 0;
        boolean taxes = taxRepository.count() > 0;
        boolean coa = accountRepository.count() >= 10;
        boolean opening = s.isOpeningBalancesSet();
        boolean company = s.getCompanyName() != null && !s.getCompanyName().isBlank()
                && !"YourCompany".equalsIgnoreCase(s.getCompanyName());
        boolean layout = (s.getDocumentFooter() != null && !s.getDocumentFooter().isBlank())
                || (s.getTermsUrl() != null && !s.getTermsUrl().isBlank())
                || (s.getLogoUrl() != null && !s.getLogoUrl().isBlank());
        boolean hasInvoice = customerInvoiceRepository.count() > 0;
        boolean payments = paymentProviderRepository.findAll().stream().anyMatch(PaymentProvider::isEnabled);

        int accDone = (fiscal ? 1 : 0) + (bank ? 1 : 0) + (taxes ? 1 : 0) + (coa ? 1 : 0);
        int invDone = (company ? 1 : 0) + (layout ? 1 : 0) + (hasInvoice ? 1 : 0) + (payments ? 1 : 0);

        return new OnboardingStatusDto(
                s.isAccountingOnboardingDismissed(),
                s.isInvoicingOnboardingDismissed(),
                fiscal, bank, taxes, coa, opening,
                company, layout, hasInvoice, payments,
                accDone, 4, invDone, 4);
    }

    private CompanySettings settings() {
        return settingsRepository.findAll().stream().findFirst()
                .orElseThrow(() -> new NotFoundException("Company settings not found"));
    }

    private CompanySettingsDto toDto(CompanySettings s) {
        return new CompanySettingsDto(
                s.getId(), s.getLockDate(), s.getAdviserLockDate(),
                s.getFiscalYearStart(), s.getFiscalYearEnd(), s.getTaxReturnPeriodicity(),
                s.getCompanyName(), s.getStreet(), s.getCity(), s.getZip(), s.getCountry(),
                s.getPhone(), s.getEmail(), s.getWebsite(), s.getVat(),
                s.getDistrict(), s.getBuildingNumber(), s.getPlotIdentification(),
                s.getCommercialRegistration(), s.getIdentificationScheme(),
                s.getFiscalLocalizationPackage(),
                s.getCurrency() != null ? s.getCurrency().getId() : null,
                s.getCurrency() != null ? s.getCurrency().getCode() : null,
                s.getLogoUrl(),
                s.getDocumentPrimaryColor(), s.getDocumentFooter(), s.getTermsUrl(),
                s.isAccountingOnboardingDismissed(), s.isInvoicingOnboardingDismissed(),
                s.isOpeningBalancesSet());
    }

    // ----- Journals CRUD -----

    @Cacheable(cacheNames = RedisCacheConfig.JOURNALS, key = "'all'")
    @Transactional(readOnly = true)
    public List<Journal> listJournals() {
        List<Journal> journals = journalRepository.findAll();
        // Initialize lazy relation before leaving the session (for Redis serialization)
        journals.forEach(j -> {
            if (j.getDefaultAccount() != null) {
                j.getDefaultAccount().getCode();
            }
        });
        return journals;
    }

    @CacheEvict(cacheNames = RedisCacheConfig.JOURNALS, allEntries = true)
    @Transactional
    public Journal saveJournal(Journal journal) {
        if (journal.getDefaultAccount() != null && journal.getDefaultAccount().getId() != null) {
            journal.setDefaultAccount(accountRepository.findById(journal.getDefaultAccount().getId())
                    .orElseThrow(() -> new NotFoundException("Account not found")));
        } else {
            journal.setDefaultAccount(null);
        }
        return journalRepository.save(journal);
    }

    @CacheEvict(cacheNames = RedisCacheConfig.JOURNALS, allEntries = true)
    @Transactional
    public void deleteJournal(Long id) {
        journalRepository.deleteById(id);
    }

    // ----- Journal items -----

    @Transactional(readOnly = true)
    public List<JournalEntryLineDto> listJournalItems(Long accountId) {
        List<JournalEntryLine> lines = accountId != null
                ? lineRepository.findAllWithDetails().stream()
                    .filter(l -> l.getAccount().getId().equals(accountId)).toList()
                : lineRepository.findAllWithDetails();
        return lines.stream().map(this::lineToDto).collect(Collectors.toList());
    }

    // ----- Manual journal entries -----

    @Transactional
    public JournalEntryDto createAndPostManualEntry(ManualEntryRequest req) {
        if (req.journalId() == null) throw new BadRequestException("journalId is required");
        if (req.lines() == null || req.lines().isEmpty()) throw new BadRequestException("At least one line required");

        LocalDate date = req.entryDate() == null ? LocalDate.now() : req.entryDate();
        accountingService.assertNotLocked(date);

        Journal journal = journalRepository.findById(req.journalId())
                .orElseThrow(() -> new NotFoundException("Journal not found: " + req.journalId()));

        List<JournalEntryLine> lines = new ArrayList<>();
        for (ManualEntryLineRequest ld : req.lines()) {
            Account account = accountRepository.findById(ld.accountId())
                    .orElseThrow(() -> new NotFoundException("Account not found: " + ld.accountId()));
            Partner partner = ld.partnerId() != null
                    ? partnerRepository.findById(ld.partnerId())
                        .orElseThrow(() -> new NotFoundException("Partner not found: " + ld.partnerId()))
                    : null;
            JournalEntryLine line = accountingService.line(account, partner, ld.label(),
                    ld.debit(), ld.credit());
            lines.add(line);
        }

        JournalEntry entry = accountingService.postEntryWithLockCheck(journal, date, req.reference(), lines);
        return accountingService.toDto(entry);
    }

    // ----- Reconcile -----

    @Transactional(readOnly = true)
    public List<JournalEntryLineDto> openItems(Long accountId) {
        return lineRepository.findOpenItems(accountId).stream()
                .map(this::lineToDto).collect(Collectors.toList());
    }

    @Transactional
    public void reconcile(ReconcileRequest req) {
        JournalEntryLine debitLine = lineRepository.findById(req.debitLineId())
                .orElseThrow(() -> new NotFoundException("Debit line not found"));
        JournalEntryLine creditLine = lineRepository.findById(req.creditLineId())
                .orElseThrow(() -> new NotFoundException("Credit line not found"));

        if (debitLine.getDebit().signum() <= 0 || creditLine.getCredit().signum() <= 0) {
            throw new BadRequestException("Select a debit line and a credit line");
        }

        BigDecimal amount = debitLine.getAmountResidual().min(creditLine.getAmountResidual());
        if (amount.signum() <= 0) throw new BadRequestException("Nothing to reconcile");

        updateResidual(debitLine, amount);
        updateResidual(creditLine, amount);
        lineRepository.save(debitLine);
        lineRepository.save(creditLine);
    }

    private void updateResidual(JournalEntryLine line, BigDecimal amount) {
        BigDecimal newResidual = line.getAmountResidual().subtract(amount);
        line.setAmountResidual(newResidual.max(BigDecimal.ZERO));
        if (line.getAmountResidual().signum() == 0) {
            line.setReconciled(true);
        }
    }

    // ----- Automatic transfers -----

    @Transactional(readOnly = true)
    public List<TransferRule> listTransferRules() {
        return transferRuleRepository.findAll();
    }

    @Transactional
    public TransferRule saveTransferRule(TransferRule rule) {
        rule.setJournal(journalRepository.findById(rule.getJournal().getId())
                .orElseThrow(() -> new NotFoundException("Journal not found")));
        rule.setSourceAccount(accountRepository.findById(rule.getSourceAccount().getId())
                .orElseThrow(() -> new NotFoundException("Source account not found")));
        rule.setDestAccount(accountRepository.findById(rule.getDestAccount().getId())
                .orElseThrow(() -> new NotFoundException("Dest account not found")));
        return transferRuleRepository.save(rule);
    }

    @Transactional
    public JournalEntryDto runTransferRule(Long id) {
        TransferRule rule = transferRuleRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Transfer rule not found: " + id));
        if (!rule.isActive()) throw new BadRequestException("Rule is inactive");

        BigDecimal amount = rule.getAmount();
        if (amount == null || amount.signum() <= 0) {
            throw new BadRequestException("Rule must have a fixed amount for manual run");
        }

        LocalDate today = LocalDate.now();
        accountingService.assertNotLocked(today);

        List<JournalEntryLine> lines = List.of(
                accountingService.line(rule.getDestAccount(), null, rule.getName(), amount, BigDecimal.ZERO),
                accountingService.line(rule.getSourceAccount(), null, rule.getName(), BigDecimal.ZERO, amount)
        );
        JournalEntry entry = accountingService.postEntryWithLockCheck(
                rule.getJournal(), today, "Transfer: " + rule.getName(), lines);
        return accountingService.toDto(entry);
    }

    @Transactional
    public void deleteTransferRule(Long id) {
        transferRuleRepository.deleteById(id);
    }

    // ----- Analytic -----

    @Cacheable(cacheNames = RedisCacheConfig.ANALYTIC_ACCOUNTS, key = "'all'")
    @Transactional(readOnly = true)
    public List<AnalyticAccount> listAnalyticAccounts() {
        return analyticAccountRepository.findAll();
    }

    @CacheEvict(cacheNames = RedisCacheConfig.ANALYTIC_ACCOUNTS, allEntries = true)
    @Transactional
    public AnalyticAccount saveAnalyticAccount(AnalyticAccount a) {
        return analyticAccountRepository.save(a);
    }

    @CacheEvict(cacheNames = RedisCacheConfig.ANALYTIC_ACCOUNTS, allEntries = true)
    public void deleteAnalyticAccount(Long id) {
        if (!analyticAccountRepository.existsById(id)) {
            throw new NotFoundException("Analytic account not found: " + id);
        }
        analyticAccountRepository.deleteById(id);
    }

    @Transactional(readOnly = true)
    public List<AnalyticLine> listAnalyticLines() {
        return analyticLineRepository.findAllByOrderByIdDesc();
    }

    @Transactional
    public AnalyticLine saveAnalyticLine(AnalyticLine line) {
        line.setAnalyticAccount(analyticAccountRepository.findById(line.getAnalyticAccount().getId())
                .orElseThrow(() -> new NotFoundException("Analytic account not found")));
        return analyticLineRepository.save(line);
    }

    // ----- Budgets -----

    @Transactional(readOnly = true)
    public List<Budget> listBudgets() {
        return budgetRepository.findAllByOrderByIdDesc();
    }

    @Transactional
    public Budget saveBudget(Budget budget) {
        if (budget.getLines() != null) {
            for (BudgetLine bl : budget.getLines()) {
                bl.setAccount(accountRepository.findById(bl.getAccount().getId())
                        .orElseThrow(() -> new NotFoundException("Account not found")));
                bl.setBudget(budget);
            }
        }
        Budget saved = budgetRepository.save(budget);
        initializeBudgetGraph(saved);
        return saved;
    }

    private void initializeBudgetGraph(Budget budget) {
        Hibernate.initialize(budget.getLines());
        if (budget.getLines() != null) {
            for (BudgetLine line : budget.getLines()) {
                Hibernate.initialize(line.getAccount());
            }
        }
    }

    @Transactional
    public Budget confirmBudget(Long id) {
        Budget b = budgetRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Budget not found: " + id));
        b.setState("CONFIRMED");
        Budget saved = budgetRepository.save(b);
        initializeBudgetGraph(saved);
        return saved;
    }

    @Transactional
    public void deleteBudget(Long id) {
        budgetRepository.deleteById(id);
    }

    // ----- Assets (Odoo-style) -----

    @Transactional(readOnly = true)
    public List<Asset> listAssets() {
        return assetRepository.findAllByOrderByIdDesc();
    }

    @Transactional(readOnly = true)
    public Asset getAsset(Long id) {
        return assetRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Asset not found: " + id));
    }

    @Transactional
    public Asset saveAsset(Asset incoming) {
        if (incoming.getName() == null || incoming.getName().isBlank()) {
            throw new BadRequestException("Asset name is required");
        }
        if (incoming.getPurchaseValue() == null || incoming.getPurchaseValue().signum() < 0) {
            throw new BadRequestException("Original value must be zero or positive");
        }

        Asset asset = incoming.getId() != null
                ? assetRepository.findById(incoming.getId())
                    .orElseThrow(() -> new NotFoundException("Asset not found: " + incoming.getId()))
                : new Asset();

        if (incoming.getId() != null && !"DRAFT".equals(asset.getState())) {
            throw new BadRequestException("Only draft assets can be edited");
        }

        asset.setName(incoming.getName().trim());
        asset.setCategory(incoming.getCategory() != null ? incoming.getCategory() : incoming.getAssetGroup());
        asset.setAssetGroup(incoming.getAssetGroup() != null ? incoming.getAssetGroup() : incoming.getCategory());
        asset.setPurchaseValue(incoming.getPurchaseValue());
        asset.setSalvageValue(incoming.getSalvageValue() != null ? incoming.getSalvageValue() : BigDecimal.ZERO);
        asset.setAcquisitionDate(incoming.getAcquisitionDate() != null ? incoming.getAcquisitionDate() : LocalDate.now());
        asset.setProrataDate(incoming.getProrataDate() != null ? incoming.getProrataDate() : asset.getAcquisitionDate());
        asset.setMethod(incoming.getMethod() != null ? incoming.getMethod() : "STRAIGHT_LINE");
        asset.setComputation(incoming.getComputation() != null ? incoming.getComputation() : "CONSTANT_PERIODS");
        asset.setDurationUnit(incoming.getDurationUnit() != null ? incoming.getDurationUnit() : "YEARS");
        asset.setDurationValue(incoming.getDurationValue() > 0 ? incoming.getDurationValue() : 5);

        int months = "MONTHS".equalsIgnoreCase(asset.getDurationUnit())
                ? asset.getDurationValue()
                : asset.getDurationValue() * 12;
        asset.setUsefulLifeMonths(Math.max(1, months));

        if (incoming.getAccumulatedDepreciation() != null) {
            asset.setAccumulatedDepreciation(incoming.getAccumulatedDepreciation());
        } else if (asset.getAccumulatedDepreciation() == null) {
            asset.setAccumulatedDepreciation(BigDecimal.ZERO);
        }

        if (incoming.getAssetModel() != null && incoming.getAssetModel().getId() != null) {
            AssetModel model = assetModelRepository.findById(incoming.getAssetModel().getId())
                    .orElseThrow(() -> new NotFoundException("Asset model not found"));
            asset.setAssetModel(model);
            // Keep client-provided duration; if still default 5 YEARS and model has months, prefer model
            if (incoming.getDurationValue() <= 0) {
                asset.setUsefulLifeMonths(Math.max(1, model.getDepreciationMonths()));
                asset.setDurationUnit("MONTHS");
                asset.setDurationValue(model.getDepreciationMonths());
            }
            if (model.getMethod() != null && (incoming.getMethod() == null || incoming.getMethod().isBlank())) {
                asset.setMethod("LINEAR".equalsIgnoreCase(model.getMethod()) ? "STRAIGHT_LINE" : model.getMethod());
            }
        } else {
            asset.setAssetModel(null);
        }

        asset.setFixedAssetAccount(resolveAccount(incoming.getFixedAssetAccount(), AccountingService.ACC_FIXED_ASSET));
        asset.setDepreciationAccount(resolveAccount(incoming.getDepreciationAccount(), AccountingService.ACC_ACCUM_DEPRECIATION));
        asset.setExpenseAccount(resolveAccount(incoming.getExpenseAccount(), AccountingService.ACC_DEPRECIATION));
        asset.setJournal(resolveJournal(incoming.getJournal()));

        if (asset.getState() == null) asset.setState("DRAFT");
        return assetRepository.save(asset);
    }

    private Account resolveAccount(Account incoming, String defaultCode) {
        if (incoming != null && incoming.getId() != null) {
            return accountRepository.findById(incoming.getId())
                    .orElseThrow(() -> new NotFoundException("Account not found: " + incoming.getId()));
        }
        return accountingService.account(defaultCode);
    }

    private Journal resolveJournal(Journal incoming) {
        if (incoming != null && incoming.getId() != null) {
            return journalRepository.findById(incoming.getId())
                    .orElseThrow(() -> new NotFoundException("Journal not found: " + incoming.getId()));
        }
        return accountingService.journalByType("GENERAL");
    }

    @Transactional
    public Asset confirmAsset(Long id) {
        Asset a = assetRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Asset not found: " + id));
        if (!"DRAFT".equals(a.getState())) {
            throw new BadRequestException("Only draft assets can be confirmed");
        }
        if (a.getPurchaseValue() == null || a.getPurchaseValue().signum() <= 0) {
            throw new BadRequestException("Original value must be positive to confirm");
        }
        if (a.getUsefulLifeMonths() <= 0) {
            throw new BadRequestException("Duration must be positive");
        }
        if (a.getFixedAssetAccount() == null || a.getDepreciationAccount() == null || a.getExpenseAccount() == null) {
            throw new BadRequestException("Fixed asset, depreciation and expense accounts are required");
        }
        if (a.getJournal() == null) {
            throw new BadRequestException("Journal is required");
        }
        a.setState("RUNNING");
        return assetRepository.save(a);
    }

    @Transactional
    public JournalEntryDto depreciateAsset(Long id) {
        Asset asset = assetRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Asset not found: " + id));
        if (!"RUNNING".equals(asset.getState())) {
            throw new BadRequestException("Asset must be running to depreciate");
        }

        BigDecimal depreciable = asset.getDepreciableValue();
        BigDecimal already = asset.getAccumulatedDepreciation() != null
                ? asset.getAccumulatedDepreciation() : BigDecimal.ZERO;
        BigDecimal remaining = depreciable.subtract(already);
        if (remaining.signum() <= 0) {
            throw new BadRequestException("Asset fully depreciated");
        }

        BigDecimal periodAmount = depreciable
                .divide(BigDecimal.valueOf(asset.getUsefulLifeMonths()), 2, RoundingMode.HALF_UP);
        BigDecimal amount = periodAmount.min(remaining);

        LocalDate today = LocalDate.now();
        accountingService.assertNotLocked(today);

        Journal journal = asset.getJournal() != null
                ? asset.getJournal()
                : accountingService.journalByType("GENERAL");
        Account expense = asset.getExpenseAccount() != null
                ? asset.getExpenseAccount()
                : accountingService.account(AccountingService.ACC_DEPRECIATION);
        Account accumulated = asset.getDepreciationAccount() != null
                ? asset.getDepreciationAccount()
                : accountingService.account(AccountingService.ACC_ACCUM_DEPRECIATION);

        List<JournalEntryLine> lines = List.of(
                accountingService.line(expense, null, "Depreciation " + asset.getName(), amount, BigDecimal.ZERO),
                accountingService.line(accumulated, null, "Depreciation " + asset.getName(), BigDecimal.ZERO, amount)
        );
        JournalEntry entry = accountingService.postEntryWithLockCheck(
                journal, today, "DEP/" + asset.getId(), lines);

        asset.setAccumulatedDepreciation(already.add(amount));
        if (asset.getAccumulatedDepreciation().compareTo(depreciable) >= 0) {
            asset.setState("CLOSED");
        }
        assetRepository.save(asset);
        return accountingService.toDto(entry);
    }

    @Transactional
    public void deleteAsset(Long id) {
        Asset a = assetRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Asset not found: " + id));
        if (!"DRAFT".equals(a.getState())) {
            throw new BadRequestException("Only draft assets can be deleted");
        }
        assetRepository.deleteById(id);
    }

    private JournalEntryLineDto lineToDto(JournalEntryLine l) {
        JournalEntry e = l.getEntry();
        return new JournalEntryLineDto(
                l.getId(),
                l.getAccount().getId(),
                l.getAccount().getCode(),
                l.getAccount().getName(),
                l.getPartner() != null ? l.getPartner().getId() : null,
                l.getPartner() != null ? l.getPartner().getName() : null,
                l.getLabel(),
                l.getDebit(),
                l.getCredit(),
                l.isReconciled(),
                l.getAmountResidual(),
                e.getId(),
                e.getEntryNumber(),
                e.getEntryDate(),
                e.getJournal().getName()
        );
    }
}
