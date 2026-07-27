package com.erp.config;

import com.erp.accounting.AccountRepository;
import com.erp.accounting.AnalyticAccountRepository;
import com.erp.accounting.JournalRepository;
import com.erp.cache.RedisCacheConfig;
import com.erp.common.NotFoundException;
import com.erp.common.list.ListQueryParams;
import com.erp.common.list.ListQueryService;
import com.erp.common.list.ListQuerySupport;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class ConfigService {

    private final PaymentTermRepository paymentTermRepository;
    private final FollowUpLevelRepository followUpLevelRepository;
    private final BankAccountRepository bankAccountRepository;
    private final ReconciliationModelRepository reconciliationModelRepository;
    private final FiscalPositionRepository fiscalPositionRepository;
    private final AccountTagRepository accountTagRepository;
    private final AccountGroupRepository accountGroupRepository;
    private final PaymentMethodConfigRepository paymentMethodConfigRepository;
    private final PaymentProviderRepository paymentProviderRepository;
    private final AssetModelRepository assetModelRepository;
    private final ProductCategoryRepository productCategoryRepository;
    private final CashRoundingRepository cashRoundingRepository;
    private final BudgetaryPositionRepository budgetaryPositionRepository;
    private final AnalyticPlanRepository analyticPlanRepository;
    private final AnalyticDistributionModelRepository analyticDistributionModelRepository;
    private final HorizontalGroupRepository horizontalGroupRepository;
    private final PaymentTokenRepository paymentTokenRepository;
    private final PaymentTransactionRepository paymentTransactionRepository;
    private final OnlineSyncConnectionRepository onlineSyncConnectionRepository;
    private final AccountingReportConfigRepository accountingReportConfigRepository;
    private final JournalRepository journalRepository;
    private final AccountRepository accountRepository;
    private final AnalyticAccountRepository analyticAccountRepository;
    private final ListQueryService listQueryService;

    public ConfigService(PaymentTermRepository paymentTermRepository,
                         FollowUpLevelRepository followUpLevelRepository,
                         BankAccountRepository bankAccountRepository,
                         ReconciliationModelRepository reconciliationModelRepository,
                         FiscalPositionRepository fiscalPositionRepository,
                         AccountTagRepository accountTagRepository,
                         AccountGroupRepository accountGroupRepository,
                         PaymentMethodConfigRepository paymentMethodConfigRepository,
                         PaymentProviderRepository paymentProviderRepository,
                         AssetModelRepository assetModelRepository,
                         ProductCategoryRepository productCategoryRepository,
                         CashRoundingRepository cashRoundingRepository,
                         BudgetaryPositionRepository budgetaryPositionRepository,
                         AnalyticPlanRepository analyticPlanRepository,
                         AnalyticDistributionModelRepository analyticDistributionModelRepository,
                         HorizontalGroupRepository horizontalGroupRepository,
                         PaymentTokenRepository paymentTokenRepository,
                         PaymentTransactionRepository paymentTransactionRepository,
                         OnlineSyncConnectionRepository onlineSyncConnectionRepository,
                         AccountingReportConfigRepository accountingReportConfigRepository,
                         JournalRepository journalRepository,
                         AccountRepository accountRepository,
                         AnalyticAccountRepository analyticAccountRepository,
                         ListQueryService listQueryService) {
        this.paymentTermRepository = paymentTermRepository;
        this.followUpLevelRepository = followUpLevelRepository;
        this.bankAccountRepository = bankAccountRepository;
        this.reconciliationModelRepository = reconciliationModelRepository;
        this.fiscalPositionRepository = fiscalPositionRepository;
        this.accountTagRepository = accountTagRepository;
        this.accountGroupRepository = accountGroupRepository;
        this.paymentMethodConfigRepository = paymentMethodConfigRepository;
        this.paymentProviderRepository = paymentProviderRepository;
        this.assetModelRepository = assetModelRepository;
        this.productCategoryRepository = productCategoryRepository;
        this.cashRoundingRepository = cashRoundingRepository;
        this.budgetaryPositionRepository = budgetaryPositionRepository;
        this.analyticPlanRepository = analyticPlanRepository;
        this.analyticDistributionModelRepository = analyticDistributionModelRepository;
        this.horizontalGroupRepository = horizontalGroupRepository;
        this.paymentTokenRepository = paymentTokenRepository;
        this.paymentTransactionRepository = paymentTransactionRepository;
        this.onlineSyncConnectionRepository = onlineSyncConnectionRepository;
        this.accountingReportConfigRepository = accountingReportConfigRepository;
        this.journalRepository = journalRepository;
        this.accountRepository = accountRepository;
        this.analyticAccountRepository = analyticAccountRepository;
        this.listQueryService = listQueryService;
    }

    /** Generic in-memory list filter for config CRUD endpoints. */
    public <T> Object filterList(List<T> all, ListQueryParams query, List<String> searchFields) {
        if (ListQuerySupport.hasQuery(query)) {
            return listQueryService.filterDtos(all, query, searchFields);
        }
        return all;
    }

    // Payment terms
    @Cacheable(cacheNames = RedisCacheConfig.PAYMENT_TERMS, key = "'all'")
    public List<PaymentTerm> listPaymentTerms() { return paymentTermRepository.findAll(); }
    @CacheEvict(cacheNames = RedisCacheConfig.PAYMENT_TERMS, allEntries = true)
    public PaymentTerm savePaymentTerm(PaymentTerm e) { return paymentTermRepository.save(e); }
    @CacheEvict(cacheNames = RedisCacheConfig.PAYMENT_TERMS, allEntries = true)
    public void deletePaymentTerm(Long id) { paymentTermRepository.deleteById(id); }

    // Follow-up levels
    public List<FollowUpLevel> listFollowUpLevels() { return followUpLevelRepository.findAll(); }
    public FollowUpLevel saveFollowUpLevel(FollowUpLevel e) { return followUpLevelRepository.save(e); }
    public void deleteFollowUpLevel(Long id) { followUpLevelRepository.deleteById(id); }

    // Bank accounts
    public List<BankAccount> listBankAccounts() { return bankAccountRepository.findAll(); }
    @Transactional
    public BankAccount saveBankAccount(BankAccount e) {
        if (e.getJournal() != null && e.getJournal().getId() != null) {
            e.setJournal(journalRepository.findById(e.getJournal().getId())
                    .orElseThrow(() -> new NotFoundException("Journal not found")));
        }
        return bankAccountRepository.save(e);
    }
    public void deleteBankAccount(Long id) { bankAccountRepository.deleteById(id); }

    // Reconciliation models
    public List<ReconciliationModel> listReconciliationModels() { return reconciliationModelRepository.findAll(); }
    @Transactional
    public ReconciliationModel saveReconciliationModel(ReconciliationModel e) {
        if (e.getAccount() != null && e.getAccount().getId() != null) {
            e.setAccount(accountRepository.findById(e.getAccount().getId())
                    .orElseThrow(() -> new NotFoundException("Account not found")));
        }
        return reconciliationModelRepository.save(e);
    }
    public void deleteReconciliationModel(Long id) { reconciliationModelRepository.deleteById(id); }

    // Fiscal positions
    @Cacheable(cacheNames = RedisCacheConfig.FISCAL_POSITIONS, key = "'all'")
    public List<FiscalPosition> listFiscalPositions() { return fiscalPositionRepository.findAll(); }
    @CacheEvict(cacheNames = RedisCacheConfig.FISCAL_POSITIONS, allEntries = true)
    public FiscalPosition saveFiscalPosition(FiscalPosition e) { return fiscalPositionRepository.save(e); }
    @CacheEvict(cacheNames = RedisCacheConfig.FISCAL_POSITIONS, allEntries = true)
    public void deleteFiscalPosition(Long id) { fiscalPositionRepository.deleteById(id); }

    // Account tags
    public List<AccountTag> listAccountTags() { return accountTagRepository.findAll(); }
    public AccountTag saveAccountTag(AccountTag e) { return accountTagRepository.save(e); }
    public void deleteAccountTag(Long id) { accountTagRepository.deleteById(id); }

    // Account groups
    public List<AccountGroup> listAccountGroups() { return accountGroupRepository.findAll(); }
    public AccountGroup saveAccountGroup(AccountGroup e) { return accountGroupRepository.save(e); }
    public void deleteAccountGroup(Long id) { accountGroupRepository.deleteById(id); }

    // Payment methods
    public List<PaymentMethodConfig> listPaymentMethods() { return paymentMethodConfigRepository.findAll(); }
    public PaymentMethodConfig savePaymentMethod(PaymentMethodConfig e) { return paymentMethodConfigRepository.save(e); }
    public void deletePaymentMethod(Long id) { paymentMethodConfigRepository.deleteById(id); }

    // Payment providers
    public List<PaymentProvider> listPaymentProviders() { return paymentProviderRepository.findAll(); }
    public PaymentProvider savePaymentProvider(PaymentProvider e) { return paymentProviderRepository.save(e); }
    public void deletePaymentProvider(Long id) { paymentProviderRepository.deleteById(id); }

    // Asset models
    public List<AssetModel> listAssetModels() { return assetModelRepository.findAll(); }
    public AssetModel saveAssetModel(AssetModel e) { return assetModelRepository.save(e); }
    public void deleteAssetModel(Long id) { assetModelRepository.deleteById(id); }

    // Product categories
    public List<ProductCategory> listProductCategories() { return productCategoryRepository.findAll(); }
    @Transactional
    public ProductCategory saveProductCategory(ProductCategory e) {
        if (e.getParent() != null && e.getParent().getId() != null) {
            e.setParent(productCategoryRepository.findById(e.getParent().getId())
                    .orElseThrow(() -> new NotFoundException("Parent category not found")));
        } else {
            e.setParent(null);
        }
        return productCategoryRepository.save(e);
    }
    public void deleteProductCategory(Long id) { productCategoryRepository.deleteById(id); }

    // Cash roundings
    public List<CashRounding> listCashRoundings() { return cashRoundingRepository.findAll(); }
    public CashRounding saveCashRounding(CashRounding e) { return cashRoundingRepository.save(e); }
    public void deleteCashRounding(Long id) { cashRoundingRepository.deleteById(id); }

    // Budgetary positions
    public List<BudgetaryPosition> listBudgetaryPositions() { return budgetaryPositionRepository.findAll(); }
    public BudgetaryPosition saveBudgetaryPosition(BudgetaryPosition e) { return budgetaryPositionRepository.save(e); }
    public void deleteBudgetaryPosition(Long id) { budgetaryPositionRepository.deleteById(id); }

    // Analytic plans
    public List<AnalyticPlan> listAnalyticPlans() { return analyticPlanRepository.findAll(); }
    public AnalyticPlan saveAnalyticPlan(AnalyticPlan e) { return analyticPlanRepository.save(e); }
    public void deleteAnalyticPlan(Long id) { analyticPlanRepository.deleteById(id); }

    // Analytic distribution models
    public List<AnalyticDistributionModel> listAnalyticDistributionModels() { return analyticDistributionModelRepository.findAll(); }
    @Transactional
    public AnalyticDistributionModel saveAnalyticDistributionModel(AnalyticDistributionModel e) {
        if (e.getAnalyticAccount() != null && e.getAnalyticAccount().getId() != null) {
            e.setAnalyticAccount(analyticAccountRepository.findById(e.getAnalyticAccount().getId())
                    .orElseThrow(() -> new NotFoundException("Analytic account not found")));
        }
        return analyticDistributionModelRepository.save(e);
    }
    public void deleteAnalyticDistributionModel(Long id) { analyticDistributionModelRepository.deleteById(id); }

    // Horizontal groups
    public List<HorizontalGroup> listHorizontalGroups() { return horizontalGroupRepository.findAll(); }
    public HorizontalGroup saveHorizontalGroup(HorizontalGroup e) { return horizontalGroupRepository.save(e); }
    public void deleteHorizontalGroup(Long id) { horizontalGroupRepository.deleteById(id); }

    // Payment tokens
    public List<PaymentToken> listPaymentTokens() { return paymentTokenRepository.findAll(); }
    public PaymentToken savePaymentToken(PaymentToken e) { return paymentTokenRepository.save(e); }
    public void deletePaymentToken(Long id) { paymentTokenRepository.deleteById(id); }

    // Payment transactions
    public List<PaymentTransaction> listPaymentTransactions() { return paymentTransactionRepository.findAll(); }
    public PaymentTransaction savePaymentTransaction(PaymentTransaction e) { return paymentTransactionRepository.save(e); }
    public void deletePaymentTransaction(Long id) { paymentTransactionRepository.deleteById(id); }

    // Online sync
    public List<OnlineSyncConnection> listOnlineSyncConnections() { return onlineSyncConnectionRepository.findAll(); }
    public OnlineSyncConnection saveOnlineSyncConnection(OnlineSyncConnection e) { return onlineSyncConnectionRepository.save(e); }
    public void deleteOnlineSyncConnection(Long id) { onlineSyncConnectionRepository.deleteById(id); }

    // Accounting reports
    public List<AccountingReportConfig> listAccountingReportConfigs() { return accountingReportConfigRepository.findAll(); }
    public AccountingReportConfig saveAccountingReportConfig(AccountingReportConfig e) { return accountingReportConfigRepository.save(e); }
    public void deleteAccountingReportConfig(Long id) { accountingReportConfigRepository.deleteById(id); }
}
