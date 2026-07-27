package com.erp.config;

import com.erp.common.list.ListQueryParser;
import com.erp.common.list.ListQueryRequest;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/config")
public class ConfigController {

    private final ConfigService service;
    private final ListQueryParser listQueryParser;

    public ConfigController(ConfigService service, ListQueryParser listQueryParser) {
        this.service = service;
        this.listQueryParser = listQueryParser;
    }

    private Object filter(List<?> all, ListQueryRequest req, List<String> fields) {
        return service.filterList(all, req.toParams(listQueryParser), fields);
    }

    @GetMapping("/payment-terms") public Object listPaymentTerms(ListQueryRequest q) { return filter(service.listPaymentTerms(), q, List.of("name", "days", "note")); }
    @PostMapping("/payment-terms") public PaymentTerm createPaymentTerm(@RequestBody PaymentTerm e) { e.setId(null); return service.savePaymentTerm(e); }
    @PutMapping("/payment-terms/{id}") public PaymentTerm updatePaymentTerm(@PathVariable Long id, @RequestBody PaymentTerm e) { e.setId(id); return service.savePaymentTerm(e); }
    @DeleteMapping("/payment-terms/{id}") public void deletePaymentTerm(@PathVariable Long id) { service.deletePaymentTerm(id); }

    @GetMapping("/follow-up-levels") public Object listFollowUpLevels(ListQueryRequest q) { return filter(service.listFollowUpLevels(), q, List.of("name", "delayDays", "action")); }
    @PostMapping("/follow-up-levels") public FollowUpLevel createFollowUpLevel(@RequestBody FollowUpLevel e) { e.setId(null); return service.saveFollowUpLevel(e); }
    @PutMapping("/follow-up-levels/{id}") public FollowUpLevel updateFollowUpLevel(@PathVariable Long id, @RequestBody FollowUpLevel e) { e.setId(id); return service.saveFollowUpLevel(e); }
    @DeleteMapping("/follow-up-levels/{id}") public void deleteFollowUpLevel(@PathVariable Long id) { service.deleteFollowUpLevel(id); }

    @GetMapping("/bank-accounts") public Object listBankAccounts(ListQueryRequest q) { return filter(service.listBankAccounts(), q, List.of("name", "bankName", "iban", "bic")); }
    @PostMapping("/bank-accounts") public BankAccount createBankAccount(@RequestBody BankAccount e) { e.setId(null); return service.saveBankAccount(e); }
    @PutMapping("/bank-accounts/{id}") public BankAccount updateBankAccount(@PathVariable Long id, @RequestBody BankAccount e) { e.setId(id); return service.saveBankAccount(e); }
    @DeleteMapping("/bank-accounts/{id}") public void deleteBankAccount(@PathVariable Long id) { service.deleteBankAccount(id); }

    @GetMapping("/reconciliation-models") public Object listReconciliationModels(ListQueryRequest q) { return filter(service.listReconciliationModels(), q, List.of("name", "matchType")); }
    @PostMapping("/reconciliation-models") public ReconciliationModel createReconciliationModel(@RequestBody ReconciliationModel e) { e.setId(null); return service.saveReconciliationModel(e); }
    @PutMapping("/reconciliation-models/{id}") public ReconciliationModel updateReconciliationModel(@PathVariable Long id, @RequestBody ReconciliationModel e) { e.setId(id); return service.saveReconciliationModel(e); }
    @DeleteMapping("/reconciliation-models/{id}") public void deleteReconciliationModel(@PathVariable Long id) { service.deleteReconciliationModel(id); }

    @GetMapping("/fiscal-positions") public Object listFiscalPositions(ListQueryRequest q) { return filter(service.listFiscalPositions(), q, List.of("name", "note")); }
    @PostMapping("/fiscal-positions") public FiscalPosition createFiscalPosition(@RequestBody FiscalPosition e) { e.setId(null); return service.saveFiscalPosition(e); }
    @PutMapping("/fiscal-positions/{id}") public FiscalPosition updateFiscalPosition(@PathVariable Long id, @RequestBody FiscalPosition e) { e.setId(id); return service.saveFiscalPosition(e); }
    @DeleteMapping("/fiscal-positions/{id}") public void deleteFiscalPosition(@PathVariable Long id) { service.deleteFiscalPosition(id); }

    @GetMapping("/account-tags") public Object listAccountTags(ListQueryRequest q) { return filter(service.listAccountTags(), q, List.of("name", "color")); }
    @PostMapping("/account-tags") public AccountTag createAccountTag(@RequestBody AccountTag e) { e.setId(null); return service.saveAccountTag(e); }
    @PutMapping("/account-tags/{id}") public AccountTag updateAccountTag(@PathVariable Long id, @RequestBody AccountTag e) { e.setId(id); return service.saveAccountTag(e); }
    @DeleteMapping("/account-tags/{id}") public void deleteAccountTag(@PathVariable Long id) { service.deleteAccountTag(id); }

    @GetMapping("/account-groups") public Object listAccountGroups(ListQueryRequest q) { return filter(service.listAccountGroups(), q, List.of("name", "codeStart", "codeEnd")); }
    @PostMapping("/account-groups") public AccountGroup createAccountGroup(@RequestBody AccountGroup e) { e.setId(null); return service.saveAccountGroup(e); }
    @PutMapping("/account-groups/{id}") public AccountGroup updateAccountGroup(@PathVariable Long id, @RequestBody AccountGroup e) { e.setId(id); return service.saveAccountGroup(e); }
    @DeleteMapping("/account-groups/{id}") public void deleteAccountGroup(@PathVariable Long id) { service.deleteAccountGroup(id); }

    @GetMapping("/payment-methods") public Object listPaymentMethods(ListQueryRequest q) { return filter(service.listPaymentMethods(), q, List.of("name", "code", "paymentType")); }
    @PostMapping("/payment-methods") public PaymentMethodConfig createPaymentMethod(@RequestBody PaymentMethodConfig e) { e.setId(null); return service.savePaymentMethod(e); }
    @PutMapping("/payment-methods/{id}") public PaymentMethodConfig updatePaymentMethod(@PathVariable Long id, @RequestBody PaymentMethodConfig e) { e.setId(id); return service.savePaymentMethod(e); }
    @DeleteMapping("/payment-methods/{id}") public void deletePaymentMethod(@PathVariable Long id) { service.deletePaymentMethod(id); }

    @GetMapping("/payment-providers") public Object listPaymentProviders(ListQueryRequest q) { return filter(service.listPaymentProviders(), q, List.of("name", "providerCode")); }
    @PostMapping("/payment-providers") public PaymentProvider createPaymentProvider(@RequestBody PaymentProvider e) { e.setId(null); return service.savePaymentProvider(e); }
    @PutMapping("/payment-providers/{id}") public PaymentProvider updatePaymentProvider(@PathVariable Long id, @RequestBody PaymentProvider e) { e.setId(id); return service.savePaymentProvider(e); }
    @DeleteMapping("/payment-providers/{id}") public void deletePaymentProvider(@PathVariable Long id) { service.deletePaymentProvider(id); }

    @GetMapping("/asset-models") public Object listAssetModels(ListQueryRequest q) { return filter(service.listAssetModels(), q, List.of("name", "method")); }
    @PostMapping("/asset-models") public AssetModel createAssetModel(@RequestBody AssetModel e) { e.setId(null); return service.saveAssetModel(e); }
    @PutMapping("/asset-models/{id}") public AssetModel updateAssetModel(@PathVariable Long id, @RequestBody AssetModel e) { e.setId(id); return service.saveAssetModel(e); }
    @DeleteMapping("/asset-models/{id}") public void deleteAssetModel(@PathVariable Long id) { service.deleteAssetModel(id); }

    @GetMapping("/product-categories") public Object listProductCategories(ListQueryRequest q) { return filter(service.listProductCategories(), q, List.of("name")); }
    @PostMapping("/product-categories") public ProductCategory createProductCategory(@RequestBody ProductCategory e) { e.setId(null); return service.saveProductCategory(e); }
    @PutMapping("/product-categories/{id}") public ProductCategory updateProductCategory(@PathVariable Long id, @RequestBody ProductCategory e) { e.setId(id); return service.saveProductCategory(e); }
    @DeleteMapping("/product-categories/{id}") public void deleteProductCategory(@PathVariable Long id) { service.deleteProductCategory(id); }

    @GetMapping("/cash-roundings") public Object listCashRoundings(ListQueryRequest q) { return filter(service.listCashRoundings(), q, List.of("name", "rounding")); }
    @PostMapping("/cash-roundings") public CashRounding createCashRounding(@RequestBody CashRounding e) { e.setId(null); return service.saveCashRounding(e); }
    @PutMapping("/cash-roundings/{id}") public CashRounding updateCashRounding(@PathVariable Long id, @RequestBody CashRounding e) { e.setId(id); return service.saveCashRounding(e); }
    @DeleteMapping("/cash-roundings/{id}") public void deleteCashRounding(@PathVariable Long id) { service.deleteCashRounding(id); }

    @GetMapping("/budgetary-positions") public Object listBudgetaryPositions(ListQueryRequest q) { return filter(service.listBudgetaryPositions(), q, List.of("name")); }
    @PostMapping("/budgetary-positions") public BudgetaryPosition createBudgetaryPosition(@RequestBody BudgetaryPosition e) { e.setId(null); return service.saveBudgetaryPosition(e); }
    @PutMapping("/budgetary-positions/{id}") public BudgetaryPosition updateBudgetaryPosition(@PathVariable Long id, @RequestBody BudgetaryPosition e) { e.setId(id); return service.saveBudgetaryPosition(e); }
    @DeleteMapping("/budgetary-positions/{id}") public void deleteBudgetaryPosition(@PathVariable Long id) { service.deleteBudgetaryPosition(id); }

    @GetMapping("/analytic-plans") public Object listAnalyticPlans(ListQueryRequest q) { return filter(service.listAnalyticPlans(), q, List.of("name")); }
    @PostMapping("/analytic-plans") public AnalyticPlan createAnalyticPlan(@RequestBody AnalyticPlan e) { e.setId(null); return service.saveAnalyticPlan(e); }
    @PutMapping("/analytic-plans/{id}") public AnalyticPlan updateAnalyticPlan(@PathVariable Long id, @RequestBody AnalyticPlan e) { e.setId(id); return service.saveAnalyticPlan(e); }
    @DeleteMapping("/analytic-plans/{id}") public void deleteAnalyticPlan(@PathVariable Long id) { service.deleteAnalyticPlan(id); }

    @GetMapping("/analytic-distribution-models") public Object listAnalyticDistributionModels(ListQueryRequest q) { return filter(service.listAnalyticDistributionModels(), q, List.of("name")); }
    @PostMapping("/analytic-distribution-models") public AnalyticDistributionModel createAnalyticDistributionModel(@RequestBody AnalyticDistributionModel e) { e.setId(null); return service.saveAnalyticDistributionModel(e); }
    @PutMapping("/analytic-distribution-models/{id}") public AnalyticDistributionModel updateAnalyticDistributionModel(@PathVariable Long id, @RequestBody AnalyticDistributionModel e) { e.setId(id); return service.saveAnalyticDistributionModel(e); }
    @DeleteMapping("/analytic-distribution-models/{id}") public void deleteAnalyticDistributionModel(@PathVariable Long id) { service.deleteAnalyticDistributionModel(id); }

    @GetMapping("/horizontal-groups") public Object listHorizontalGroups(ListQueryRequest q) { return filter(service.listHorizontalGroups(), q, List.of("name")); }
    @PostMapping("/horizontal-groups") public HorizontalGroup createHorizontalGroup(@RequestBody HorizontalGroup e) { e.setId(null); return service.saveHorizontalGroup(e); }
    @PutMapping("/horizontal-groups/{id}") public HorizontalGroup updateHorizontalGroup(@PathVariable Long id, @RequestBody HorizontalGroup e) { e.setId(id); return service.saveHorizontalGroup(e); }
    @DeleteMapping("/horizontal-groups/{id}") public void deleteHorizontalGroup(@PathVariable Long id) { service.deleteHorizontalGroup(id); }

    @GetMapping("/payment-tokens") public Object listPaymentTokens(ListQueryRequest q) { return filter(service.listPaymentTokens(), q, List.of("name", "provider")); }
    @PostMapping("/payment-tokens") public PaymentToken createPaymentToken(@RequestBody PaymentToken e) { e.setId(null); return service.savePaymentToken(e); }
    @PutMapping("/payment-tokens/{id}") public PaymentToken updatePaymentToken(@PathVariable Long id, @RequestBody PaymentToken e) { e.setId(id); return service.savePaymentToken(e); }
    @DeleteMapping("/payment-tokens/{id}") public void deletePaymentToken(@PathVariable Long id) { service.deletePaymentToken(id); }

    @GetMapping("/payment-transactions") public Object listPaymentTransactions(ListQueryRequest q) { return filter(service.listPaymentTransactions(), q, List.of("reference", "state")); }
    @PostMapping("/payment-transactions") public PaymentTransaction createPaymentTransaction(@RequestBody PaymentTransaction e) { e.setId(null); return service.savePaymentTransaction(e); }
    @PutMapping("/payment-transactions/{id}") public PaymentTransaction updatePaymentTransaction(@PathVariable Long id, @RequestBody PaymentTransaction e) { e.setId(id); return service.savePaymentTransaction(e); }
    @DeleteMapping("/payment-transactions/{id}") public void deletePaymentTransaction(@PathVariable Long id) { service.deletePaymentTransaction(id); }

    @GetMapping("/online-sync") public Object listOnlineSync(ListQueryRequest q) { return filter(service.listOnlineSyncConnections(), q, List.of("name", "provider")); }
    @PostMapping("/online-sync") public OnlineSyncConnection createOnlineSync(@RequestBody OnlineSyncConnection e) { e.setId(null); return service.saveOnlineSyncConnection(e); }
    @PutMapping("/online-sync/{id}") public OnlineSyncConnection updateOnlineSync(@PathVariable Long id, @RequestBody OnlineSyncConnection e) { e.setId(id); return service.saveOnlineSyncConnection(e); }
    @DeleteMapping("/online-sync/{id}") public void deleteOnlineSync(@PathVariable Long id) { service.deleteOnlineSyncConnection(id); }

    @GetMapping("/accounting-reports") public Object listAccountingReports(ListQueryRequest q) { return filter(service.listAccountingReportConfigs(), q, List.of("name", "reportType")); }
    @PostMapping("/accounting-reports") public AccountingReportConfig createAccountingReport(@RequestBody AccountingReportConfig e) { e.setId(null); return service.saveAccountingReportConfig(e); }
    @PutMapping("/accounting-reports/{id}") public AccountingReportConfig updateAccountingReport(@PathVariable Long id, @RequestBody AccountingReportConfig e) { e.setId(id); return service.saveAccountingReportConfig(e); }
    @DeleteMapping("/accounting-reports/{id}") public void deleteAccountingReport(@PathVariable Long id) { service.deleteAccountingReportConfig(id); }
}
