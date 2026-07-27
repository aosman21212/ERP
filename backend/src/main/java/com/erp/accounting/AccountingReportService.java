package com.erp.accounting;

import com.erp.accounting.dto.*;
import com.erp.audit.AuditService;
import com.erp.sales.CustomerInvoice;
import com.erp.sales.CustomerInvoiceRepository;
import com.erp.purchase.VendorBill;
import com.erp.purchase.VendorBillRepository;
import com.erp.common.NotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.stream.Collectors;

/**
 * Odoo Accounting reports: Balance Sheet, P&amp;L, and extended Odoo 19 reporting suite.
 */
@Service
public class AccountingReportService {

    private static final Set<String> ASSET_TYPES = Set.of(
            "Bank and Cash", "Current Assets", "Non-current Assets", "Prepayments",
            "Fixed Assets", "Receivable"
    );
    private static final Set<String> LIABILITY_TYPES = Set.of(
            "Payable", "Credit Card", "Current Liabilities", "Non-current Liabilities"
    );
    private static final Set<String> EQUITY_TYPES = Set.of("Equity", "Current Year Earnings");
    private static final Set<String> INCOME_TYPES = Set.of("Income", "Other Income");
    private static final Set<String> EXPENSE_TYPES = Set.of(
            "Expenses", "Depreciation", "Cost of Revenue", "Other Expenses"
    );
    private static final Set<String> CASH_TYPES = Set.of("Bank and Cash");
    private static final Set<String> INVESTING_TYPES = Set.of("Fixed Assets", "Non-current Assets");
    private static final Set<String> FINANCING_TYPES = Set.of(
            "Equity", "Non-current Liabilities", "Credit Card"
    );

    private final JournalEntryLineRepository lineRepository;
    private final CustomerInvoiceRepository invoiceRepository;
    private final VendorBillRepository billRepository;
    private final BudgetRepository budgetRepository;
    private final DeferredScheduleRepository deferredScheduleRepository;
    private final AssetRepository assetRepository;
    private final AnalyticLineRepository analyticLineRepository;
    private final AuditService auditService;

    public AccountingReportService(JournalEntryLineRepository lineRepository,
                                   CustomerInvoiceRepository invoiceRepository,
                                   VendorBillRepository billRepository,
                                   BudgetRepository budgetRepository,
                                   DeferredScheduleRepository deferredScheduleRepository,
                                   AssetRepository assetRepository,
                                   AnalyticLineRepository analyticLineRepository,
                                   AuditService auditService) {
        this.lineRepository = lineRepository;
        this.invoiceRepository = invoiceRepository;
        this.billRepository = billRepository;
        this.budgetRepository = budgetRepository;
        this.deferredScheduleRepository = deferredScheduleRepository;
        this.assetRepository = assetRepository;
        this.analyticLineRepository = analyticLineRepository;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public FinancialReportDto balanceSheet() {
        List<AccountBalanceDto> balances = computeBalances();
        ReportSectionDto assetsSection = section("Assets", balances, ASSET_TYPES, true);
        ReportSectionDto liabilitiesSection = section("Liabilities", balances, LIABILITY_TYPES, false);
        ReportSectionDto equitySection = section("Equity", balances, EQUITY_TYPES, false);

        BigDecimal netIncome = sectionTotal(balances, INCOME_TYPES, false)
                .subtract(sectionTotal(balances, EXPENSE_TYPES, true));

        List<AccountBalanceDto> equityLines = new ArrayList<>(equitySection.lines());
        if (netIncome.signum() != 0) {
            equityLines.add(new AccountBalanceDto(
                    null, "CURYR", "Current Year Earnings", "Current Year Earnings",
                    BigDecimal.ZERO, BigDecimal.ZERO, netIncome));
        }
        BigDecimal equitySubtotal = equitySection.subtotal().add(netIncome);
        ReportSectionDto equityWithPnl = new ReportSectionDto("Equity", equityLines, equitySubtotal);

        List<ReportSectionDto> sections = List.of(assetsSection, liabilitiesSection, equityWithPnl);
        BigDecimal assets = assetsSection.subtotal();
        BigDecimal liabEquity = liabilitiesSection.subtotal().add(equitySubtotal);
        return new FinancialReportDto("Balance Sheet", sections, assets.subtract(liabEquity));
    }

    @Transactional(readOnly = true)
    public FinancialReportDto profitAndLoss() {
        List<AccountBalanceDto> balances = computeBalances();
        BigDecimal income = sectionTotal(balances, INCOME_TYPES, false);
        BigDecimal expenses = sectionTotal(balances, EXPENSE_TYPES, true);
        List<ReportSectionDto> sections = List.of(
                section("Income", balances, INCOME_TYPES, false),
                section("Expenses", balances, EXPENSE_TYPES, true)
        );
        return new FinancialReportDto("Profit & Loss", sections, income.subtract(expenses));
    }

    @Transactional(readOnly = true)
    public FinancialReportDto trialBalance() {
        List<AccountBalanceDto> balances = computeBalances();
        BigDecimal totalDebit = balances.stream().map(AccountBalanceDto::debit).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal totalCredit = balances.stream().map(AccountBalanceDto::credit).reduce(BigDecimal.ZERO, BigDecimal::add);
        List<ReportSectionDto> sections = List.of(new ReportSectionDto("Trial Balance", balances, totalDebit.subtract(totalCredit)));
        return new FinancialReportDto("Trial Balance", sections, totalDebit.subtract(totalCredit));
    }

    @Transactional(readOnly = true)
    public List<GeneralLedgerLineDto> generalLedger(Long accountId) {
        BigDecimal running = BigDecimal.ZERO;
        List<GeneralLedgerLineDto> result = new ArrayList<>();
        List<JournalEntryLine> lines = lineRepository.findAllWithDetails().stream()
                .filter(l -> "POSTED".equals(l.getEntry().getState()))
                .filter(l -> accountId == null || l.getAccount().getId().equals(accountId))
                .sorted(Comparator.comparing((JournalEntryLine l) -> l.getEntry().getEntryDate())
                        .thenComparing(l -> l.getId()))
                .toList();
        for (JournalEntryLine l : lines) {
            running = running.add(l.getDebit()).subtract(l.getCredit());
            result.add(new GeneralLedgerLineDto(
                    l.getEntry().getEntryDate(),
                    l.getEntry().getEntryNumber(),
                    l.getAccount().getCode(),
                    l.getAccount().getName(),
                    l.getPartner() != null ? l.getPartner().getName() : null,
                    l.getLabel(),
                    l.getDebit(),
                    l.getCredit(),
                    running));
        }
        return result;
    }

    @Transactional(readOnly = true)
    public List<AgedLineDto> agedReceivable() {
        return agedDocuments(true);
    }

    @Transactional(readOnly = true)
    public List<AgedLineDto> agedPayable() {
        return agedDocuments(false);
    }

    private List<AgedLineDto> agedDocuments(boolean receivable) {
        LocalDate today = LocalDate.now();
        List<AgedLineDto> lines = new ArrayList<>();
        if (receivable) {
            for (CustomerInvoice inv : invoiceRepository.findAllByOrderByIdDesc()) {
                if (!"INVOICE".equals(inv.getDocumentType())) continue;
                if (!"POSTED".equals(inv.getState())) continue;
                long days = inv.getDueDate() != null
                        ? ChronoUnit.DAYS.between(inv.getDueDate(), today) : 0;
                if (days < 0) days = 0;
                lines.add(new AgedLineDto(
                        inv.getPartner().getId(), inv.getPartner().getName(),
                        inv.getName(), inv.getAmountTotal(), days, bucket(days)));
            }
        } else {
            for (VendorBill bill : billRepository.findAllByOrderByIdDesc()) {
                if (!"BILL".equals(bill.getDocumentType())) continue;
                if (!"POSTED".equals(bill.getState())) continue;
                long days = bill.getDueDate() != null
                        ? ChronoUnit.DAYS.between(bill.getDueDate(), today) : 0;
                if (days < 0) days = 0;
                lines.add(new AgedLineDto(
                        bill.getPartner().getId(), bill.getPartner().getName(),
                        bill.getName(), bill.getAmountTotal(), days, bucket(days)));
            }
        }
        return lines;
    }

    private String bucket(long days) {
        if (days <= 30) return "0-30";
        if (days <= 60) return "31-60";
        if (days <= 90) return "61-90";
        return "90+";
    }

    @Transactional(readOnly = true)
    public List<TaxReturnLineDto> taxReturn() {
        Map<Long, TaxReturnLineDto> map = new LinkedHashMap<>();
        for (JournalEntryLine line : lineRepository.findAllWithDetails()) {
            if (!"POSTED".equals(line.getEntry().getState())) continue;
            String code = line.getAccount().getCode();
            if (!"132000".equals(code) && !"252000".equals(code)) continue;
            BigDecimal taxAmt = line.getDebit().subtract(line.getCredit()).abs();
            if (taxAmt.signum() == 0) continue;
            Long key = line.getAccount().getId();
            TaxReturnLineDto prev = map.get(key);
            BigDecimal total = (prev != null ? prev.taxAmount() : BigDecimal.ZERO).add(taxAmt);
            map.put(key, new TaxReturnLineDto(
                    key, line.getAccount().getName(), BigDecimal.ZERO,
                    BigDecimal.ZERO, total));
        }
        return new ArrayList<>(map.values());
    }

    private List<AccountBalanceDto> computeBalances() {
        Map<Long, AccountBalanceDto> map = new LinkedHashMap<>();
        for (JournalEntryLine line : lineRepository.findAllWithDetails()) {
            if (!"POSTED".equals(line.getEntry().getState())) continue;
            Account a = line.getAccount();
            AccountBalanceDto prev = map.get(a.getId());
            BigDecimal debit = (prev != null ? prev.debit() : BigDecimal.ZERO).add(line.getDebit());
            BigDecimal credit = (prev != null ? prev.credit() : BigDecimal.ZERO).add(line.getCredit());
            map.put(a.getId(), new AccountBalanceDto(
                    a.getId(), a.getCode(), a.getName(), a.getType(),
                    debit, credit, debit.subtract(credit)));
        }
        return map.values().stream()
                .filter(b -> b.debit().signum() != 0 || b.credit().signum() != 0)
                .sorted(Comparator.comparing(AccountBalanceDto::code))
                .collect(Collectors.toList());
    }

    private ReportSectionDto section(String name, List<AccountBalanceDto> all,
                                     Set<String> types, boolean debitNormal) {
        List<AccountBalanceDto> lines = all.stream()
                .filter(b -> types.contains(b.type()))
                .map(b -> new AccountBalanceDto(
                        b.accountId(), b.code(), b.name(), b.type(),
                        b.debit(), b.credit(),
                        displayBalance(b.balance(), debitNormal)))
                .filter(b -> b.balance().signum() != 0)
                .collect(Collectors.toList());
        BigDecimal subtotal = lines.stream()
                .map(AccountBalanceDto::balance)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        return new ReportSectionDto(name, lines, subtotal);
    }

    private BigDecimal sectionTotal(List<AccountBalanceDto> all, Set<String> types, boolean debitNormal) {
        return all.stream()
                .filter(b -> types.contains(b.type()))
                .map(b -> displayBalance(b.balance(), debitNormal))
                .filter(b -> b.signum() != 0)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    /** Balance = Debit − Credit; show credit-normal accounts as positive when credited. */
    private BigDecimal displayBalance(BigDecimal raw, boolean debitNormal) {
        return debitNormal ? raw : raw.negate();
    }

    @Transactional(readOnly = true)
    public List<BudgetVsActualLineDto> budgetVsActual(Long budgetId) {
        Budget budget = budgetRepository.findById(budgetId)
                .orElseThrow(() -> new NotFoundException("Budget not found: " + budgetId));
        LocalDate from = budget.getDateFrom();
        LocalDate to = budget.getDateTo();
        List<BudgetVsActualLineDto> lines = new ArrayList<>();
        for (BudgetLine bl : budget.getLines()) {
            Long accountId = bl.getAccount().getId();
            BigDecimal planned = bl.getPlannedAmount();
            BigDecimal actual = lineRepository.findAllWithDetails().stream()
                    .filter(l -> l.getEntry() != null && "POSTED".equals(l.getEntry().getState()))
                    .filter(l -> l.getAccount() != null && accountId.equals(l.getAccount().getId()))
                    .filter(l -> {
                        LocalDate d = l.getEntry().getEntryDate();
                        return d != null && !d.isBefore(from) && !d.isAfter(to);
                    })
                    .map(l -> l.getDebit().subtract(l.getCredit()))
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            lines.add(new BudgetVsActualLineDto(
                    accountId,
                    bl.getAccount().getCode(),
                    bl.getAccount().getName(),
                    planned,
                    actual,
                    planned.subtract(actual)
            ));
        }
        return lines;
    }

    /**
     * Cash flow proxy: classify cash/bank movements by counterpart account type
     * into operating / investing / financing sections.
     */
    @Transactional(readOnly = true)
    public FinancialReportDto cashFlow() {
        Map<Long, List<JournalEntryLine>> byEntry = lineRepository.findAllWithDetails().stream()
                .filter(l -> "POSTED".equals(l.getEntry().getState()))
                .collect(Collectors.groupingBy(l -> l.getEntry().getId()));

        Map<String, BigDecimal> buckets = new LinkedHashMap<>();
        buckets.put("Operating Activities", BigDecimal.ZERO);
        buckets.put("Investing Activities", BigDecimal.ZERO);
        buckets.put("Financing Activities", BigDecimal.ZERO);

        Map<String, List<AccountBalanceDto>> sectionLines = new LinkedHashMap<>();
        for (String k : buckets.keySet()) sectionLines.put(k, new ArrayList<>());

        for (List<JournalEntryLine> entryLines : byEntry.values()) {
            List<JournalEntryLine> cashLines = entryLines.stream()
                    .filter(l -> CASH_TYPES.contains(l.getAccount().getType()))
                    .toList();
            if (cashLines.isEmpty()) continue;

            String section = "Operating Activities";
            for (JournalEntryLine l : entryLines) {
                String type = l.getAccount().getType();
                if (CASH_TYPES.contains(type)) continue;
                if (INVESTING_TYPES.contains(type)) {
                    section = "Investing Activities";
                    break;
                }
                if (FINANCING_TYPES.contains(type)) {
                    section = "Financing Activities";
                    break;
                }
            }

            for (JournalEntryLine cash : cashLines) {
                // Cash increase = debit on bank/cash
                BigDecimal net = cash.getDebit().subtract(cash.getCredit());
                if (net.signum() == 0) continue;
                buckets.merge(section, net, BigDecimal::add);
                Account a = cash.getAccount();
                sectionLines.get(section).add(new AccountBalanceDto(
                        a.getId(), a.getCode(), a.getName() + " (" + cash.getEntry().getEntryNumber() + ")",
                        a.getType(), cash.getDebit(), cash.getCredit(), net));
            }
        }

        List<ReportSectionDto> sections = new ArrayList<>();
        BigDecimal netChange = BigDecimal.ZERO;
        for (Map.Entry<String, BigDecimal> e : buckets.entrySet()) {
            List<AccountBalanceDto> lines = sectionLines.get(e.getKey());
            sections.add(new ReportSectionDto(e.getKey(), lines, e.getValue()));
            netChange = netChange.add(e.getValue());
        }
        return new FinancialReportDto("Cash Flow Statement", sections, netChange);
    }

    @Transactional(readOnly = true)
    public ExecutiveSummaryDto executiveSummary() {
        FinancialReportDto bs = balanceSheet();
        FinancialReportDto pl = profitAndLoss();
        FinancialReportDto cf = cashFlow();

        BigDecimal assets = bs.sections().stream()
                .filter(s -> "Assets".equals(s.name()))
                .map(ReportSectionDto::subtotal)
                .findFirst().orElse(BigDecimal.ZERO);
        BigDecimal liabilities = bs.sections().stream()
                .filter(s -> "Liabilities".equals(s.name()))
                .map(ReportSectionDto::subtotal)
                .findFirst().orElse(BigDecimal.ZERO);
        BigDecimal equity = bs.sections().stream()
                .filter(s -> "Equity".equals(s.name()))
                .map(ReportSectionDto::subtotal)
                .findFirst().orElse(BigDecimal.ZERO);
        BigDecimal income = pl.sections().stream()
                .filter(s -> "Income".equals(s.name()))
                .map(ReportSectionDto::subtotal)
                .findFirst().orElse(BigDecimal.ZERO);
        BigDecimal expenses = pl.sections().stream()
                .filter(s -> "Expenses".equals(s.name()))
                .map(ReportSectionDto::subtotal)
                .findFirst().orElse(BigDecimal.ZERO);

        BigDecimal cash = computeBalances().stream()
                .filter(b -> CASH_TYPES.contains(b.type()))
                .map(AccountBalanceDto::balance)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal ar = agedReceivable().stream()
                .map(AgedLineDto::amount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal ap = agedPayable().stream()
                .map(AgedLineDto::amount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        List<ExecutiveKpiDto> kpis = List.of(
                new ExecutiveKpiDto("Total Assets", assets, "Liquidity"),
                new ExecutiveKpiDto("Cash & Bank", cash, "Liquidity"),
                new ExecutiveKpiDto("Receivables (open)", ar, "Liquidity"),
                new ExecutiveKpiDto("Payables (open)", ap, "Liquidity"),
                new ExecutiveKpiDto("Net Cash Change", cf.total(), "Liquidity"),
                new ExecutiveKpiDto("Income", income, "Profitability"),
                new ExecutiveKpiDto("Expenses", expenses, "Profitability"),
                new ExecutiveKpiDto("Net Income", pl.total(), "Profitability"),
                new ExecutiveKpiDto("Liabilities", liabilities, "Position"),
                new ExecutiveKpiDto("Equity", equity, "Position")
        );
        return new ExecutiveSummaryDto("Executive Summary", kpis);
    }

    @Transactional(readOnly = true)
    public List<PartnerLedgerLineDto> partnerLedger(Long partnerId) {
        BigDecimal running = BigDecimal.ZERO;
        List<PartnerLedgerLineDto> result = new ArrayList<>();
        List<JournalEntryLine> lines = lineRepository.findAllWithDetails().stream()
                .filter(l -> "POSTED".equals(l.getEntry().getState()))
                .filter(l -> l.getPartner() != null)
                .filter(l -> partnerId == null || partnerId.equals(l.getPartner().getId()))
                .sorted(Comparator.comparing((JournalEntryLine l) -> l.getEntry().getEntryDate())
                        .thenComparing(JournalEntryLine::getId))
                .toList();
        for (JournalEntryLine l : lines) {
            running = running.add(l.getDebit()).subtract(l.getCredit());
            result.add(new PartnerLedgerLineDto(
                    l.getPartner().getId(),
                    l.getPartner().getName(),
                    l.getEntry().getEntryDate(),
                    l.getEntry().getEntryNumber(),
                    l.getAccount().getCode(),
                    l.getAccount().getName(),
                    l.getLabel(),
                    l.getDebit(),
                    l.getCredit(),
                    running));
        }
        return result;
    }

    @Transactional(readOnly = true)
    public List<JournalAuditLineDto> journalAudit() {
        return lineRepository.findAllWithDetails().stream()
                .filter(l -> "POSTED".equals(l.getEntry().getState()))
                .sorted(Comparator
                        .comparing((JournalEntryLine l) -> l.getEntry().getJournal().getCode())
                        .thenComparing(l -> l.getEntry().getEntryDate())
                        .thenComparing(JournalEntryLine::getId))
                .map(l -> new JournalAuditLineDto(
                        l.getEntry().getJournal().getCode(),
                        l.getEntry().getJournal().getName(),
                        l.getEntry().getEntryDate(),
                        l.getEntry().getEntryNumber(),
                        l.getAccount().getCode(),
                        l.getAccount().getName(),
                        l.getPartner() != null ? l.getPartner().getName() : null,
                        l.getLabel(),
                        l.getDebit(),
                        l.getCredit()))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<AnalyticReportLineDto> analyticReport() {
        return analyticLineRepository.findAllWithAccount().stream()
                .map(l -> new AnalyticReportLineDto(
                        l.getAnalyticAccount().getId(),
                        l.getAnalyticAccount().getCode(),
                        l.getAnalyticAccount().getName(),
                        l.getAmount(),
                        l.getJournalEntryLineId()))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<DeferredReportLineDto> deferredReport(String scheduleType) {
        return deferredScheduleRepository.findAll().stream()
                .filter(s -> scheduleType == null || scheduleType.equalsIgnoreCase(s.getScheduleType()))
                .sorted(Comparator.comparing(DeferredSchedule::getStartDate, Comparator.nullsLast(Comparator.naturalOrder())))
                .map(s -> {
                    BigDecimal total = s.getTotalAmount() != null ? s.getTotalAmount() : BigDecimal.ZERO;
                    BigDecimal recognized = s.getRecognizedAmount() != null ? s.getRecognizedAmount() : BigDecimal.ZERO;
                    return new DeferredReportLineDto(
                            s.getId(), s.getName(), s.getScheduleType(),
                            s.getStartDate(), s.getEndDate(),
                            total, recognized, total.subtract(recognized), s.getState());
                })
                .toList();
    }

    @Transactional(readOnly = true)
    public List<DepreciationScheduleLineDto> depreciationSchedule() {
        return assetRepository.findAll().stream()
                .sorted(Comparator.comparing(Asset::getAcquisitionDate, Comparator.nullsLast(Comparator.naturalOrder())))
                .map(a -> new DepreciationScheduleLineDto(
                        a.getId(),
                        a.getName(),
                        a.getCategory() != null ? a.getCategory() : a.getAssetGroup(),
                        a.getAcquisitionDate(),
                        a.getPurchaseValue(),
                        a.getSalvageValue(),
                        a.getAccumulatedDepreciation(),
                        a.getBookValue(),
                        a.getMethod(),
                        a.getState()))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<InvoiceAnalysisLineDto> invoiceAnalysis() {
        Map<String, InvoiceAnalysisLineDto> map = new LinkedHashMap<>();
        for (CustomerInvoice inv : invoiceRepository.findAllByOrderByIdDesc()) {
            String key = "Customer " + inv.getDocumentType() + "|" + inv.getState();
            map.merge(key, new InvoiceAnalysisLineDto(
                            "Customer " + inv.getDocumentType(), inv.getState(), 1,
                            nz(inv.getAmountUntaxed()), nz(inv.getAmountTax()), nz(inv.getAmountTotal())),
                    (a, b) -> new InvoiceAnalysisLineDto(
                            a.documentType(), a.state(), a.count() + b.count(),
                            a.amountUntaxed().add(b.amountUntaxed()),
                            a.amountTax().add(b.amountTax()),
                            a.amountTotal().add(b.amountTotal())));
        }
        for (VendorBill bill : billRepository.findAllByOrderByIdDesc()) {
            String key = "Vendor " + bill.getDocumentType() + "|" + bill.getState();
            map.merge(key, new InvoiceAnalysisLineDto(
                            "Vendor " + bill.getDocumentType(), bill.getState(), 1,
                            nz(bill.getAmountUntaxed()), nz(bill.getAmountTax()), nz(bill.getAmountTotal())),
                    (a, b) -> new InvoiceAnalysisLineDto(
                            a.documentType(), a.state(), a.count() + b.count(),
                            a.amountUntaxed().add(b.amountUntaxed()),
                            a.amountTax().add(b.amountTax()),
                            a.amountTotal().add(b.amountTotal())));
        }
        return new ArrayList<>(map.values());
    }

    @Transactional(readOnly = true)
    public List<AuditTrailLineDto> auditTrail() {
        return auditService.recent().stream()
                .map(e -> new AuditTrailLineDto(
                        e.getId(), e.getCreatedAt(), e.getUsername(),
                        e.getEntityType(), e.getEntityId(), e.getAction(), e.getDetail()))
                .toList();
    }

    private static BigDecimal nz(BigDecimal v) {
        return v != null ? v : BigDecimal.ZERO;
    }
}
