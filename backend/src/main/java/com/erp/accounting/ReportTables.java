package com.erp.accounting;

import com.erp.accounting.dto.*;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;
import java.util.function.Function;

/** Converts typed report DTOs into a flat ReportTableDto for Excel/PDF export. */
public final class ReportTables {

    private ReportTables() {}

    public static ReportTableDto fromFinancial(FinancialReportDto report) {
        List<String> cols = List.of("Section", "Code", "Account", "Debit", "Credit", "Balance");
        List<List<String>> rows = new ArrayList<>();
        for (ReportSectionDto section : report.sections()) {
            for (AccountBalanceDto line : section.lines()) {
                rows.add(List.of(
                        section.name(),
                        str(line.code()),
                        str(line.name()),
                        money(line.debit()),
                        money(line.credit()),
                        money(line.balance())));
            }
            rows.add(List.of(section.name() + " Subtotal", "", "", "", "", money(section.subtotal())));
        }
        rows.add(List.of("Total", "", "", "", "", money(report.total())));
        return new ReportTableDto(report.title(), cols, rows);
    }

    public static ReportTableDto fromExecutive(ExecutiveSummaryDto report) {
        List<String> cols = List.of("Group", "KPI", "Value");
        List<List<String>> rows = report.kpis().stream()
                .map(k -> List.of(str(k.group()), str(k.name()), money(k.value())))
                .toList();
        return new ReportTableDto(report.title(), cols, rows);
    }

    public static ReportTableDto fromGeneralLedger(List<GeneralLedgerLineDto> lines) {
        return table("General Ledger",
                List.of("Date", "Entry", "Code", "Account", "Partner", "Label", "Debit", "Credit", "Balance"),
                lines, l -> List.of(
                        str(l.entryDate()), str(l.entryNumber()), str(l.accountCode()), str(l.accountName()),
                        str(l.partnerName()), str(l.label()), money(l.debit()), money(l.credit()), money(l.balance())));
    }

    public static ReportTableDto fromAged(String title, List<AgedLineDto> lines) {
        return table(title,
                List.of("Partner", "Document", "Amount", "Days Overdue", "Bucket"),
                lines, l -> List.of(str(l.partnerName()), str(l.documentName()), money(l.amount()),
                        String.valueOf(l.daysOverdue()), str(l.bucket())));
    }

    public static ReportTableDto fromTaxReturn(List<TaxReturnLineDto> lines) {
        return table("Tax Return",
                List.of("Account", "Base", "Tax Rate", "Tax Amount"),
                lines, l -> List.of(str(l.taxName()), money(l.baseAmount()), money(l.rate()), money(l.taxAmount())));
    }

    public static ReportTableDto fromBudget(List<BudgetVsActualLineDto> lines) {
        return table("Budget vs Actual",
                List.of("Code", "Account", "Planned", "Actual", "Variance"),
                lines, l -> List.of(str(l.accountCode()), str(l.accountName()),
                        money(l.planned()), money(l.actual()), money(l.variance())));
    }

    public static ReportTableDto fromPartnerLedger(List<PartnerLedgerLineDto> lines) {
        return table("Partner Ledger",
                List.of("Partner", "Date", "Entry", "Code", "Account", "Label", "Debit", "Credit", "Balance"),
                lines, l -> List.of(str(l.partnerName()), str(l.date()), str(l.entryNumber()),
                        str(l.accountCode()), str(l.accountName()), str(l.label()),
                        money(l.debit()), money(l.credit()), money(l.balance())));
    }

    public static ReportTableDto fromJournalAudit(List<JournalAuditLineDto> lines) {
        return table("Journal Audit",
                List.of("Journal", "Date", "Entry", "Code", "Account", "Partner", "Label", "Debit", "Credit"),
                lines, l -> List.of(str(l.journalCode()) + " " + str(l.journalName()), str(l.date()),
                        str(l.entryNumber()), str(l.accountCode()), str(l.accountName()),
                        str(l.partnerName()), str(l.label()), money(l.debit()), money(l.credit())));
    }

    public static ReportTableDto fromAnalytic(List<AnalyticReportLineDto> lines) {
        return table("Analytic Report",
                List.of("Code", "Analytic Account", "Amount", "JE Line Id"),
                lines, l -> List.of(str(l.analyticCode()), str(l.analyticName()),
                        money(l.amount()), str(l.journalEntryLineId())));
    }

    public static ReportTableDto fromDeferred(String title, List<DeferredReportLineDto> lines) {
        return table(title,
                List.of("Name", "Type", "Start", "End", "Total", "Recognized", "Remaining", "State"),
                lines, l -> List.of(str(l.name()), str(l.scheduleType()), str(l.startDate()), str(l.endDate()),
                        money(l.totalAmount()), money(l.recognizedAmount()), money(l.remaining()), str(l.state())));
    }

    public static ReportTableDto fromDepreciation(List<DepreciationScheduleLineDto> lines) {
        return table("Depreciation Schedule",
                List.of("Asset", "Category", "Acquisition", "Purchase", "Salvage", "Accum. Dep.", "Book Value", "Method", "State"),
                lines, l -> List.of(str(l.assetName()), str(l.category()), str(l.acquisitionDate()),
                        money(l.purchaseValue()), money(l.salvageValue()), money(l.accumulatedDepreciation()),
                        money(l.bookValue()), str(l.method()), str(l.state())));
    }

    public static ReportTableDto fromInvoiceAnalysis(List<InvoiceAnalysisLineDto> lines) {
        return table("Invoice Analysis",
                List.of("Document Type", "State", "Count", "Untaxed", "Tax", "Total"),
                lines, l -> List.of(str(l.documentType()), str(l.state()), String.valueOf(l.count()),
                        money(l.amountUntaxed()), money(l.amountTax()), money(l.amountTotal())));
    }

    public static ReportTableDto fromAuditTrail(List<AuditTrailLineDto> lines) {
        return table("Audit Trail",
                List.of("When", "User", "Entity", "Entity Id", "Action", "Detail"),
                lines, l -> List.of(str(l.createdAt()), str(l.username()), str(l.entityType()),
                        str(l.entityId()), str(l.action()), str(l.detail())));
    }

    private static <T> ReportTableDto table(String title, List<String> cols, List<T> lines,
                                            Function<T, List<String>> mapper) {
        List<List<String>> rows = new ArrayList<>();
        for (T line : lines) rows.add(mapper.apply(line));
        return new ReportTableDto(title, cols, rows);
    }

    private static String money(BigDecimal v) {
        return v == null ? "0" : v.toPlainString();
    }

    private static String str(Object v) {
        return v == null ? "" : Objects.toString(v);
    }
}
