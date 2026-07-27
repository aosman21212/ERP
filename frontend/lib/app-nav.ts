/** Odoo 19–style main app navigation (sidebar + dashboard hubs). */

export type NavItem = { labelKey: string; href: string };

export type NavGroup = {
  /** Stable id for localStorage and i18n (sections.*) */
  sectionKey: string;
  items: NavItem[];
  defaultOpen?: boolean;
};

export type NavTopItem = NavItem | { sectionKey: string };

export const APP_NAV_GROUPS: NavGroup[] = [
  {
    sectionKey: "sales",
    defaultOpen: true,
    items: [
      { labelKey: "nav.saleOrders", href: "/sales" },
      { labelKey: "nav.customerInvoices", href: "/sales/invoices" },
      { labelKey: "nav.creditNotes", href: "/sales/credit-notes" },
      { labelKey: "nav.customers", href: "/customers" },
    ],
  },
  {
    sectionKey: "purchase",
    defaultOpen: true,
    items: [
      { labelKey: "nav.purchaseOrders", href: "/purchase" },
      { labelKey: "nav.vendorBills", href: "/purchase/bills" },
      { labelKey: "nav.vendorCreditNotes", href: "/purchase/credit-notes" },
      { labelKey: "nav.vendors", href: "/vendors" },
    ],
  },
  {
    sectionKey: "accounting",
    defaultOpen: true,
    items: [
      { labelKey: "nav.accountingOverview", href: "/accounting/dashboard" },
      { labelKey: "nav.customerInvoices", href: "/sales/invoices" },
      { labelKey: "nav.vendorBills", href: "/purchase/bills" },
      { labelKey: "nav.journalEntries", href: "/accounting" },
      { labelKey: "nav.journalItems", href: "/accounting/journal-items" },
      { labelKey: "nav.chartOfAccounts", href: "/accounting/accounts" },
      { labelKey: "nav.journals", href: "/accounting/journals" },
      { labelKey: "nav.reconcile", href: "/accounting/reconcile" },
      { labelKey: "nav.cheatSheet", href: "/accounting/cheat-sheet" },
    ],
  },
  {
    sectionKey: "reporting",
    defaultOpen: true,
    items: [
      { labelKey: "nav.allReports", href: "/accounting/reports" },
      { labelKey: "nav.balanceSheet", href: "/accounting/reports/balance-sheet" },
      { labelKey: "nav.profitLoss", href: "/accounting/reports/profit-loss" },
      { labelKey: "nav.cashFlow", href: "/accounting/reports/cash-flow" },
      { labelKey: "nav.executiveSummary", href: "/accounting/reports/executive-summary" },
      { labelKey: "nav.trialBalance", href: "/accounting/reports/trial-balance" },
      { labelKey: "nav.generalLedger", href: "/accounting/reports/general-ledger" },
      { labelKey: "nav.journalAudit", href: "/accounting/reports/journal-audit" },
      { labelKey: "nav.partnerLedger", href: "/accounting/reports/partner-ledger" },
      { labelKey: "nav.agedReceivable", href: "/accounting/reports/aged-receivable" },
      { labelKey: "nav.agedPayable", href: "/accounting/reports/aged-payable" },
      { labelKey: "nav.taxReturn", href: "/accounting/reports/tax-return" },
      { labelKey: "nav.analyticReport", href: "/accounting/reports/analytic" },
      { labelKey: "nav.deferredRevenue", href: "/accounting/reports/deferred-revenue" },
      { labelKey: "nav.deferredExpense", href: "/accounting/reports/deferred-expense" },
      { labelKey: "nav.depreciationSchedule", href: "/accounting/reports/depreciation-schedule" },
      { labelKey: "nav.budgetVsActual", href: "/accounting/reports/budget-vs-actual" },
      { labelKey: "nav.invoiceAnalysis", href: "/accounting/reports/invoice-analysis" },
      { labelKey: "nav.auditTrail", href: "/accounting/reports/audit-trail" },
    ],
  },
  {
    sectionKey: "bankCash",
    defaultOpen: false,
    items: [
      { labelKey: "nav.bankReconciliation", href: "/accounting/bank-reconciliation" },
      { labelKey: "nav.customerPayments", href: "/accounting/payments?type=INBOUND" },
      { labelKey: "nav.vendorPayments", href: "/accounting/payments?type=OUTBOUND" },
      { labelKey: "nav.batchPayments", href: "/accounting/batch-payments" },
      { labelKey: "nav.automaticTransfers", href: "/accounting/transfers" },
    ],
  },
  {
    sectionKey: "inventory",
    defaultOpen: false,
    items: [{ labelKey: "nav.stockOnHand", href: "/inventory" }],
  },
  {
    sectionKey: "management",
    defaultOpen: false,
    items: [
      { labelKey: "nav.fixedAssets", href: "/accounting/assets" },
      { labelKey: "nav.budgets", href: "/accounting/budgets" },
      { labelKey: "nav.analyticAccounts", href: "/accounting/analytic-accounts" },
      { labelKey: "nav.analyticItems", href: "/accounting/analytic-items" },
      { labelKey: "nav.deferredSchedules", href: "/accounting/deferred" },
      { labelKey: "nav.yearEndClosing", href: "/accounting/year-end" },
      { labelKey: "nav.fiscalPeriods", href: "/accounting/fiscal-periods" },
      { labelKey: "nav.lockDates", href: "/accounting/lock-dates" },
    ],
  },
  {
    sectionKey: "configuration",
    defaultOpen: false,
    items: [
      { labelKey: "nav.settings", href: "/settings" },
      { labelKey: "nav.products", href: "/products" },
      { labelKey: "nav.partners", href: "/partners" },
      { labelKey: "nav.unitsOfMeasure", href: "/uom" },
      { labelKey: "nav.taxes", href: "/taxes" },
    ],
  },
];

export const APP_NAV_TOP: NavTopItem[] = [
  { labelKey: "nav.dashboard", href: "/dashboard" },
  ...APP_NAV_GROUPS.flatMap((g) => [{ sectionKey: g.sectionKey } as NavTopItem, ...g.items]),
];

export const REPORT_NAV_ITEMS: NavItem[] =
  APP_NAV_GROUPS.find((g) => g.sectionKey === "reporting")?.items.filter(
    (i) => i.href !== "/accounting/reports"
  ) ?? [];

export const ACCOUNTING_HUB_GROUPS: { titleKey: string; items: NavItem[] }[] = [
  {
    titleKey: "hubs.operations",
    items: [
      { labelKey: "nav.journalEntries", href: "/accounting" },
      { labelKey: "nav.journalItems", href: "/accounting/journal-items" },
      { labelKey: "nav.chartOfAccounts", href: "/accounting/accounts" },
      { labelKey: "nav.reconcile", href: "/accounting/reconcile" },
    ],
  },
  {
    titleKey: "hubs.reports",
    items: [
      { labelKey: "nav.allReports", href: "/accounting/reports" },
      { labelKey: "nav.balanceSheet", href: "/accounting/reports/balance-sheet" },
      { labelKey: "nav.profitLoss", href: "/accounting/reports/profit-loss" },
      { labelKey: "nav.cashFlow", href: "/accounting/reports/cash-flow" },
      { labelKey: "nav.trialBalance", href: "/accounting/reports/trial-balance" },
    ],
  },
  {
    titleKey: "hubs.bankCash",
    items: [
      { labelKey: "nav.bankReconciliation", href: "/accounting/bank-reconciliation" },
      { labelKey: "nav.customerPayments", href: "/accounting/payments?type=INBOUND" },
      { labelKey: "nav.vendorPayments", href: "/accounting/payments?type=OUTBOUND" },
    ],
  },
  {
    titleKey: "hubs.periodEnd",
    items: [
      { labelKey: "nav.lockDates", href: "/accounting/lock-dates" },
      { labelKey: "nav.yearEndClosing", href: "/accounting/year-end" },
      { labelKey: "nav.fiscalPeriods", href: "/accounting/fiscal-periods" },
    ],
  },
];

export function navGroupStorageKey(sectionKey: string): string {
  return `erp-nav-open-${sectionKey}`;
}

export function isNavItemActive(
  href: string,
  pathname: string,
  searchParams: URLSearchParams
): boolean {
  const [path, query] = href.split("?");
  if (path === "/accounting") {
    return pathname === "/accounting";
  }
  if (pathname !== path && !pathname.startsWith(path + "/")) return false;
  if (!query) return true;
  const expected = new URLSearchParams(query);
  for (const [k, v] of expected.entries()) {
    if (searchParams.get(k) !== v) return false;
  }
  return true;
}

export function isGroupActive(group: NavGroup, pathname: string, searchParams: URLSearchParams): boolean {
  return group.items.some((item) => isNavItemActive(item.href, pathname, searchParams));
}

/** @deprecated use labelKey — resolve with t() in UI */
export function navItemLabel(item: NavItem): string {
  return item.labelKey;
}
