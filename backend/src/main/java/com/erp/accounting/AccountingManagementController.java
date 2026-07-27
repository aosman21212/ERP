package com.erp.accounting;

import com.erp.accounting.dto.*;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
public class AccountingManagementController {

    private final AccountingExtendedService service;

    public AccountingManagementController(AccountingExtendedService service) {
        this.service = service;
    }

    // Lock dates / company settings
    @GetMapping("/company-settings")
    public CompanySettingsDto getSettings() {
        return service.getSettings();
    }

    @PutMapping("/company-settings")
    public CompanySettingsDto updateSettings(@RequestBody CompanySettingsDto dto) {
        return service.updateSettings(dto);
    }

    @GetMapping("/onboarding")
    public OnboardingStatusDto onboarding() {
        return service.getOnboardingStatus();
    }

    @PostMapping("/onboarding/accounting/dismiss")
    public CompanySettingsDto dismissAccounting() {
        return service.dismissAccountingOnboarding();
    }

    @PostMapping("/onboarding/invoicing/dismiss")
    public CompanySettingsDto dismissInvoicing() {
        return service.dismissInvoicingOnboarding();
    }

    // Journal items
    @GetMapping("/journal-items")
    public List<JournalEntryLineDto> journalItems(@RequestParam(required = false) Long accountId) {
        return service.listJournalItems(accountId);
    }

    // Manual journal entry
    @PostMapping("/journal-entries/manual")
    public JournalEntryDto createManualEntry(@RequestBody ManualEntryRequest request) {
        return service.createAndPostManualEntry(request);
    }

    // Reconcile
    @GetMapping("/reconcile/open-items")
    public List<JournalEntryLineDto> openItems(@RequestParam(required = false) Long accountId) {
        return service.openItems(accountId);
    }

    @PostMapping("/reconcile")
    public void reconcile(@RequestBody ReconcileRequest request) {
        service.reconcile(request);
    }

    // Automatic transfers
    @GetMapping("/transfer-rules")
    public List<TransferRule> listTransferRules() {
        return service.listTransferRules();
    }

    @PostMapping("/transfer-rules")
    public TransferRule createTransferRule(@RequestBody TransferRule rule) {
        rule.setId(null);
        return service.saveTransferRule(rule);
    }

    @PutMapping("/transfer-rules/{id}")
    public TransferRule updateTransferRule(@PathVariable Long id, @RequestBody TransferRule rule) {
        rule.setId(id);
        return service.saveTransferRule(rule);
    }

    @PostMapping("/transfer-rules/{id}/run")
    public JournalEntryDto runTransferRule(@PathVariable Long id) {
        return service.runTransferRule(id);
    }

    @DeleteMapping("/transfer-rules/{id}")
    public void deleteTransferRule(@PathVariable Long id) {
        service.deleteTransferRule(id);
    }

    // Analytic
    @GetMapping("/analytic-accounts")
    public List<AnalyticAccount> listAnalyticAccounts() {
        return service.listAnalyticAccounts();
    }

    @PostMapping("/analytic-accounts")
    public AnalyticAccount createAnalyticAccount(@RequestBody AnalyticAccount account) {
        account.setId(null);
        return service.saveAnalyticAccount(account);
    }

    @PutMapping("/analytic-accounts/{id}")
    public AnalyticAccount updateAnalyticAccount(@PathVariable Long id, @RequestBody AnalyticAccount account) {
        account.setId(id);
        return service.saveAnalyticAccount(account);
    }

    @DeleteMapping("/analytic-accounts/{id}")
    public void deleteAnalyticAccount(@PathVariable Long id) {
        service.deleteAnalyticAccount(id);
    }

    @GetMapping("/analytic-lines")
    public List<AnalyticLine> listAnalyticLines() {
        return service.listAnalyticLines();
    }

    @PostMapping("/analytic-lines")
    public AnalyticLine createAnalyticLine(@RequestBody AnalyticLine line) {
        line.setId(null);
        return service.saveAnalyticLine(line);
    }

    // Budgets
    @GetMapping("/budgets")
    public List<Budget> listBudgets() {
        return service.listBudgets();
    }

    @PostMapping("/budgets")
    public Budget createBudget(@RequestBody Budget budget) {
        budget.setId(null);
        return service.saveBudget(budget);
    }

    @PutMapping("/budgets/{id}")
    public Budget updateBudget(@PathVariable Long id, @RequestBody Budget budget) {
        budget.setId(id);
        return service.saveBudget(budget);
    }

    @PostMapping("/budgets/{id}/confirm")
    public Budget confirmBudget(@PathVariable Long id) {
        return service.confirmBudget(id);
    }

    @DeleteMapping("/budgets/{id}")
    public void deleteBudget(@PathVariable Long id) {
        service.deleteBudget(id);
    }

    // Assets
    @GetMapping("/assets")
    public List<Asset> listAssets() {
        return service.listAssets();
    }

    @GetMapping("/assets/{id}")
    public Asset getAsset(@PathVariable Long id) {
        return service.getAsset(id);
    }

    @PostMapping("/assets")
    public Asset createAsset(@RequestBody Asset asset) {
        asset.setId(null);
        return service.saveAsset(asset);
    }

    @PutMapping("/assets/{id}")
    public Asset updateAsset(@PathVariable Long id, @RequestBody Asset asset) {
        asset.setId(id);
        return service.saveAsset(asset);
    }

    @PostMapping("/assets/{id}/confirm")
    public Asset confirmAsset(@PathVariable Long id) {
        return service.confirmAsset(id);
    }

    @PostMapping("/assets/{id}/depreciate")
    public JournalEntryDto depreciateAsset(@PathVariable Long id) {
        return service.depreciateAsset(id);
    }

    @DeleteMapping("/assets/{id}")
    public void deleteAsset(@PathVariable Long id) {
        service.deleteAsset(id);
    }
}
