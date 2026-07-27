package com.erp.accounting;

import com.erp.accounting.dto.*;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/reports")
public class AccountingReportController {

    private final AccountingReportService reportService;
    private final ReportExportService exportService;

    public AccountingReportController(AccountingReportService reportService,
                                      ReportExportService exportService) {
        this.reportService = reportService;
        this.exportService = exportService;
    }

    @GetMapping("/balance-sheet")
    public FinancialReportDto balanceSheet() {
        return reportService.balanceSheet();
    }

    @GetMapping("/balance-sheet/export")
    public ResponseEntity<byte[]> exportBalanceSheet(@RequestParam(defaultValue = "xlsx") String format) {
        return exportService.export(ReportTables.fromFinancial(reportService.balanceSheet()), format, "balance-sheet");
    }

    @GetMapping("/profit-loss")
    public FinancialReportDto profitAndLoss() {
        return reportService.profitAndLoss();
    }

    @GetMapping("/profit-loss/export")
    public ResponseEntity<byte[]> exportProfitLoss(@RequestParam(defaultValue = "xlsx") String format) {
        return exportService.export(ReportTables.fromFinancial(reportService.profitAndLoss()), format, "profit-loss");
    }

    @GetMapping("/budget-vs-actual")
    public List<BudgetVsActualLineDto> budgetVsActual(@RequestParam Long budgetId) {
        return reportService.budgetVsActual(budgetId);
    }

    @GetMapping("/budget-vs-actual/export")
    public ResponseEntity<byte[]> exportBudgetVsActual(@RequestParam Long budgetId,
                                                       @RequestParam(defaultValue = "xlsx") String format) {
        return exportService.export(ReportTables.fromBudget(reportService.budgetVsActual(budgetId)), format, "budget-vs-actual");
    }

    @GetMapping("/trial-balance")
    public FinancialReportDto trialBalance() {
        return reportService.trialBalance();
    }

    @GetMapping("/trial-balance/export")
    public ResponseEntity<byte[]> exportTrialBalance(@RequestParam(defaultValue = "xlsx") String format) {
        return exportService.export(ReportTables.fromFinancial(reportService.trialBalance()), format, "trial-balance");
    }

    @GetMapping("/general-ledger")
    public List<GeneralLedgerLineDto> generalLedger(@RequestParam(required = false) Long accountId) {
        return reportService.generalLedger(accountId);
    }

    @GetMapping("/general-ledger/export")
    public ResponseEntity<byte[]> exportGeneralLedger(@RequestParam(required = false) Long accountId,
                                                      @RequestParam(defaultValue = "xlsx") String format) {
        return exportService.export(ReportTables.fromGeneralLedger(reportService.generalLedger(accountId)), format, "general-ledger");
    }

    @GetMapping("/aged-receivable")
    public List<AgedLineDto> agedReceivable() {
        return reportService.agedReceivable();
    }

    @GetMapping("/aged-receivable/export")
    public ResponseEntity<byte[]> exportAgedReceivable(@RequestParam(defaultValue = "xlsx") String format) {
        return exportService.export(ReportTables.fromAged("Aged Receivable", reportService.agedReceivable()), format, "aged-receivable");
    }

    @GetMapping("/aged-payable")
    public List<AgedLineDto> agedPayable() {
        return reportService.agedPayable();
    }

    @GetMapping("/aged-payable/export")
    public ResponseEntity<byte[]> exportAgedPayable(@RequestParam(defaultValue = "xlsx") String format) {
        return exportService.export(ReportTables.fromAged("Aged Payable", reportService.agedPayable()), format, "aged-payable");
    }

    @GetMapping("/tax-return")
    public List<TaxReturnLineDto> taxReturn() {
        return reportService.taxReturn();
    }

    @GetMapping("/tax-return/export")
    public ResponseEntity<byte[]> exportTaxReturn(@RequestParam(defaultValue = "xlsx") String format) {
        return exportService.export(ReportTables.fromTaxReturn(reportService.taxReturn()), format, "tax-return");
    }

    @GetMapping("/cash-flow")
    public FinancialReportDto cashFlow() {
        return reportService.cashFlow();
    }

    @GetMapping("/cash-flow/export")
    public ResponseEntity<byte[]> exportCashFlow(@RequestParam(defaultValue = "xlsx") String format) {
        return exportService.export(ReportTables.fromFinancial(reportService.cashFlow()), format, "cash-flow");
    }

    @GetMapping("/executive-summary")
    public ExecutiveSummaryDto executiveSummary() {
        return reportService.executiveSummary();
    }

    @GetMapping("/executive-summary/export")
    public ResponseEntity<byte[]> exportExecutiveSummary(@RequestParam(defaultValue = "xlsx") String format) {
        return exportService.export(ReportTables.fromExecutive(reportService.executiveSummary()), format, "executive-summary");
    }

    @GetMapping("/partner-ledger")
    public List<PartnerLedgerLineDto> partnerLedger(@RequestParam(required = false) Long partnerId) {
        return reportService.partnerLedger(partnerId);
    }

    @GetMapping("/partner-ledger/export")
    public ResponseEntity<byte[]> exportPartnerLedger(@RequestParam(required = false) Long partnerId,
                                                      @RequestParam(defaultValue = "xlsx") String format) {
        return exportService.export(ReportTables.fromPartnerLedger(reportService.partnerLedger(partnerId)), format, "partner-ledger");
    }

    @GetMapping("/journal-audit")
    public List<JournalAuditLineDto> journalAudit() {
        return reportService.journalAudit();
    }

    @GetMapping("/journal-audit/export")
    public ResponseEntity<byte[]> exportJournalAudit(@RequestParam(defaultValue = "xlsx") String format) {
        return exportService.export(ReportTables.fromJournalAudit(reportService.journalAudit()), format, "journal-audit");
    }

    @GetMapping("/analytic")
    public List<AnalyticReportLineDto> analytic() {
        return reportService.analyticReport();
    }

    @GetMapping("/analytic/export")
    public ResponseEntity<byte[]> exportAnalytic(@RequestParam(defaultValue = "xlsx") String format) {
        return exportService.export(ReportTables.fromAnalytic(reportService.analyticReport()), format, "analytic");
    }

    @GetMapping("/deferred-revenue")
    public List<DeferredReportLineDto> deferredRevenue() {
        return reportService.deferredReport("REVENUE");
    }

    @GetMapping("/deferred-revenue/export")
    public ResponseEntity<byte[]> exportDeferredRevenue(@RequestParam(defaultValue = "xlsx") String format) {
        return exportService.export(
                ReportTables.fromDeferred("Deferred Revenue", reportService.deferredReport("REVENUE")),
                format, "deferred-revenue");
    }

    @GetMapping("/deferred-expense")
    public List<DeferredReportLineDto> deferredExpense() {
        return reportService.deferredReport("EXPENSE");
    }

    @GetMapping("/deferred-expense/export")
    public ResponseEntity<byte[]> exportDeferredExpense(@RequestParam(defaultValue = "xlsx") String format) {
        return exportService.export(
                ReportTables.fromDeferred("Deferred Expense", reportService.deferredReport("EXPENSE")),
                format, "deferred-expense");
    }

    @GetMapping("/depreciation-schedule")
    public List<DepreciationScheduleLineDto> depreciationSchedule() {
        return reportService.depreciationSchedule();
    }

    @GetMapping("/depreciation-schedule/export")
    public ResponseEntity<byte[]> exportDepreciationSchedule(@RequestParam(defaultValue = "xlsx") String format) {
        return exportService.export(ReportTables.fromDepreciation(reportService.depreciationSchedule()), format, "depreciation-schedule");
    }

    @GetMapping("/invoice-analysis")
    public List<InvoiceAnalysisLineDto> invoiceAnalysis() {
        return reportService.invoiceAnalysis();
    }

    @GetMapping("/invoice-analysis/export")
    public ResponseEntity<byte[]> exportInvoiceAnalysis(@RequestParam(defaultValue = "xlsx") String format) {
        return exportService.export(ReportTables.fromInvoiceAnalysis(reportService.invoiceAnalysis()), format, "invoice-analysis");
    }

    @GetMapping("/audit-trail")
    public List<AuditTrailLineDto> auditTrail() {
        return reportService.auditTrail();
    }

    @GetMapping("/audit-trail/export")
    public ResponseEntity<byte[]> exportAuditTrail(@RequestParam(defaultValue = "xlsx") String format) {
        return exportService.export(ReportTables.fromAuditTrail(reportService.auditTrail()), format, "audit-trail");
    }
}
