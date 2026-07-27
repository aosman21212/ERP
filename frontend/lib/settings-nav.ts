export type FieldType = "text" | "number" | "boolean" | "select" | "relation";

export interface FieldDef {
  key: string;
  label: string;
  type?: FieldType;
  options?: { value: string; label: string }[];
  /** For type=relation: API to load options */
  relationApi?: string;
  /** Label field on related object (default: name) */
  relationLabel?: string;
  /** Optional code/sku field shown in option label */
  relationCode?: string;
}

export interface ColumnDef {
  key: string;
  label: string;
  render?: (row: any) => string;
}

export interface ConfigPageDef {
  title: string;
  subtitle?: string;
  apiPath: string;
  columns: ColumnDef[];
  fields: FieldDef[];
  external?: boolean;
  href?: string;
}

export const SETTINGS_SECTIONS: {
  sectionKey: string;
  items: { labelKey?: string; label: string; slug: string; external?: string }[];
}[] = [
  {
    sectionKey: "settingsSections.getStarted",
    items: [
      { labelKey: "pages.settingsCompany.title", label: "Company Data", slug: "company", external: "/settings/company" },
      { labelKey: "pages.settingsDocumentLayout.title", label: "Documents Layout", slug: "document-layout", external: "/settings/document-layout" },
      { labelKey: "nav.fiscalPeriods", label: "Accounting Periods", slug: "fiscal-periods", external: "/accounting/fiscal-periods" },
      { labelKey: "nav.accountingOverview", label: "Accounting Overview", slug: "accounting-dashboard", external: "/accounting/dashboard" },
      { labelKey: "pages.dangerZone.title", label: "Reset test data", slug: "danger-zone", external: "/settings/danger-zone" },
    ],
  },
  {
    sectionKey: "settingsSections.invoicing",
    items: [
      { label: "Payment Terms", slug: "payment-terms" },
      { label: "Follow-up Levels", slug: "follow-up-levels" },
      { labelKey: "nav.customerPayments", label: "Customer Payments", slug: "customer-payments", external: "/accounting/payments?type=INBOUND" },
      { labelKey: "nav.vendorPayments", label: "Vendor Payments", slug: "vendor-payments", external: "/accounting/payments?type=OUTBOUND" },
      { labelKey: "nav.batchPayments", label: "Batch Payments", slug: "batch-payments", external: "/accounting/batch-payments" },
    ],
  },
  {
    sectionKey: "settingsSections.bank",
    items: [
      { label: "Bank Accounts", slug: "bank-accounts" },
      { label: "Reconciliation Models", slug: "reconciliation-models" },
      { labelKey: "nav.bankReconciliation", label: "Bank Reconciliation", slug: "bank-reconciliation", external: "/accounting/bank-reconciliation" },
      { label: "Online Synchronization", slug: "online-sync" },
    ],
  },
  {
    sectionKey: "sections.reporting",
    items: [
      { labelKey: "nav.allReports", label: "All Reports", slug: "reports-hub", external: "/accounting/reports" },
      { labelKey: "nav.balanceSheet", label: "Balance Sheet", slug: "balance-sheet", external: "/accounting/reports/balance-sheet" },
      { labelKey: "nav.profitLoss", label: "Profit & Loss", slug: "profit-loss", external: "/accounting/reports/profit-loss" },
      { labelKey: "nav.trialBalance", label: "Trial Balance", slug: "trial-balance", external: "/accounting/reports/trial-balance" },
      { labelKey: "nav.generalLedger", label: "General Ledger", slug: "general-ledger", external: "/accounting/reports/general-ledger" },
      { labelKey: "nav.agedReceivable", label: "Aged Receivable", slug: "aged-receivable", external: "/accounting/reports/aged-receivable" },
      { labelKey: "nav.agedPayable", label: "Aged Payable", slug: "aged-payable", external: "/accounting/reports/aged-payable" },
      { labelKey: "nav.taxReturn", label: "Tax Return", slug: "tax-return", external: "/accounting/reports/tax-return" },
    ],
  },
  {
    sectionKey: "sections.accounting",
    items: [
      { labelKey: "nav.chartOfAccounts", label: "Chart of Accounts", slug: "accounts", external: "/accounting/accounts" },
      { labelKey: "nav.journals", label: "Journals", slug: "journals", external: "/accounting/journals" },
      { label: "Fiscal Positions", slug: "fiscal-positions" },
      { labelKey: "nav.taxes", label: "Taxes", slug: "taxes", external: "/taxes" },
      { label: "Account Tags", slug: "account-tags" },
      { label: "Account Groups", slug: "account-groups" },
      { label: "Horizontal Groups", slug: "horizontal-groups" },
    ],
  },
  {
    sectionKey: "settingsSections.onlinePayment",
    items: [
      { label: "Payment Providers", slug: "payment-providers" },
      { label: "Payment Methods", slug: "payment-methods" },
      { label: "Payment Tokens", slug: "payment-tokens" },
      { label: "Payment Transactions", slug: "payment-transactions" },
    ],
  },
  {
    sectionKey: "sections.management",
    items: [
      { label: "Asset Models", slug: "asset-models" },
      { labelKey: "nav.fixedAssets", label: "Fixed Assets", slug: "assets", external: "/accounting/assets" },
      { labelKey: "nav.budgets", label: "Budgets", slug: "budgets", external: "/accounting/budgets" },
      { labelKey: "nav.deferredSchedules", label: "Deferred Schedules", slug: "deferred", external: "/accounting/deferred" },
      { labelKey: "nav.yearEndClosing", label: "Year-End Closing", slug: "year-end", external: "/accounting/year-end" },
      { labelKey: "nav.lockDates", label: "Lock Dates", slug: "lock-dates", external: "/accounting/lock-dates" },
      { labelKey: "nav.stockOnHand", label: "Inventory", slug: "inventory", external: "/inventory" },
      { label: "Product Categories", slug: "product-categories" },
      { labelKey: "nav.unitsOfMeasure", label: "Units of Measure", slug: "uom", external: "/uom" },
      { label: "Cash Roundings", slug: "cash-roundings" },
      { label: "Budgetary Positions", slug: "budgetary-positions" },
      { label: "Accounting Reports", slug: "accounting-reports" },
    ],
  },
  {
    sectionKey: "settingsSections.analyticAccounting",
    items: [
      { label: "Analytic Plans", slug: "analytic-plans" },
      { label: "Analytic Distribution Models", slug: "analytic-distribution-models" },
      { labelKey: "nav.analyticAccounts", label: "Analytic Accounts", slug: "analytic-accounts", external: "/accounting/analytic-accounts" },
    ],
  },
];

export const CONFIG_PAGES: Record<string, ConfigPageDef> = {
  "payment-terms": {
    title: "Payment Terms",
    subtitle: "Define when customer payments are due",
    apiPath: "/api/config/payment-terms",
    columns: [
      { key: "name", label: "Name" },
      { key: "days", label: "Days" },
      { key: "note", label: "Note" },
    ],
    fields: [
      { key: "name", label: "Name" },
      { key: "days", label: "Days", type: "number" },
      { key: "note", label: "Note" },
    ],
  },
  "follow-up-levels": {
    title: "Follow-up Levels",
    subtitle: "Collection reminders by overdue days",
    apiPath: "/api/config/follow-up-levels",
    columns: [
      { key: "name", label: "Name" },
      { key: "delayDays", label: "Delay (days)" },
      { key: "action", label: "Action" },
    ],
    fields: [
      { key: "name", label: "Name" },
      { key: "delayDays", label: "Delay Days", type: "number" },
      { key: "action", label: "Action" },
    ],
  },
  "bank-accounts": {
    title: "Bank Accounts",
    subtitle: "Add and manage bank accounts (name, IBAN, BIC, journal)",
    apiPath: "/api/config/bank-accounts",
    columns: [
      { key: "name", label: "Name" },
      { key: "bankName", label: "Bank" },
      { key: "iban", label: "IBAN" },
      { key: "bic", label: "BIC" },
      { key: "accountNumber", label: "Account #" },
      { key: "journal", label: "Journal", render: (r) => r.journal?.name || "-" },
      { key: "active", label: "Active", render: (r) => (r.active ? "Yes" : "No") },
    ],
    fields: [
      { key: "name", label: "Name" },
      { key: "bankName", label: "Bank Name" },
      { key: "iban", label: "IBAN / Account Number" },
      { key: "bic", label: "BIC / SWIFT" },
      { key: "accountNumber", label: "Account Number (legacy)" },
      {
        key: "journal",
        label: "Journal",
        type: "relation",
        relationApi: "/api/journals",
        relationLabel: "name",
        relationCode: "code",
      },
      { key: "active", label: "Active", type: "boolean" },
    ],
  },
  "reconciliation-models": {
    title: "Reconciliation Models",
    subtitle: "Rules for matching bank statement lines",
    apiPath: "/api/config/reconciliation-models",
    columns: [
      { key: "name", label: "Name" },
      { key: "matchType", label: "Match Type" },
      { key: "account", label: "Account", render: (r) => (r.account ? `${r.account.code} ${r.account.name}` : "-") },
    ],
    fields: [
      { key: "name", label: "Name" },
      { key: "matchType", label: "Match Type" },
      {
        key: "account",
        label: "Account",
        type: "relation",
        relationApi: "/api/accounts",
        relationLabel: "name",
        relationCode: "code",
      },
    ],
  },
  "fiscal-positions": {
    title: "Fiscal Positions",
    subtitle: "Tax mapping rules by region or customer type",
    apiPath: "/api/config/fiscal-positions",
    columns: [
      { key: "name", label: "Name" },
      { key: "note", label: "Note" },
      { key: "active", label: "Active", render: (r) => (r.active ? "Yes" : "No") },
    ],
    fields: [
      { key: "name", label: "Name" },
      { key: "note", label: "Note" },
      { key: "active", label: "Active", type: "boolean" },
    ],
  },
  "account-tags": {
    title: "Account Tags",
    apiPath: "/api/config/account-tags",
    columns: [{ key: "name", label: "Name" }, { key: "color", label: "Color" }],
    fields: [{ key: "name", label: "Name" }, { key: "color", label: "Color" }],
  },
  "account-groups": {
    title: "Account Groups",
    apiPath: "/api/config/account-groups",
    columns: [
      { key: "name", label: "Name" },
      { key: "codeStart", label: "From" },
      { key: "codeEnd", label: "To" },
    ],
    fields: [
      { key: "name", label: "Name" },
      { key: "codeStart", label: "Code Start" },
      { key: "codeEnd", label: "Code End" },
    ],
  },
  "payment-methods": {
    title: "Payment Methods",
    apiPath: "/api/config/payment-methods",
    columns: [
      { key: "name", label: "Name" },
      { key: "code", label: "Code" },
      { key: "paymentType", label: "Type" },
    ],
    fields: [
      { key: "name", label: "Name" },
      { key: "code", label: "Code" },
      {
        key: "paymentType",
        label: "Type",
        type: "select",
        options: [
          { value: "INBOUND", label: "Inbound" },
          { value: "OUTBOUND", label: "Outbound" },
        ],
      },
    ],
  },
  "payment-providers": {
    title: "Payment Providers",
    apiPath: "/api/config/payment-providers",
    columns: [
      { key: "name", label: "Name" },
      { key: "providerCode", label: "Code" },
      { key: "enabled", label: "Enabled", render: (r) => (r.enabled ? "Yes" : "No") },
    ],
    fields: [
      { key: "name", label: "Name" },
      { key: "providerCode", label: "Provider Code" },
      { key: "enabled", label: "Enabled", type: "boolean" },
    ],
  },
  "asset-models": {
    title: "Asset Models",
    apiPath: "/api/config/asset-models",
    columns: [
      { key: "name", label: "Name" },
      { key: "depreciationMonths", label: "Months" },
      { key: "method", label: "Method" },
    ],
    fields: [
      { key: "name", label: "Name" },
      { key: "depreciationMonths", label: "Depreciation Months", type: "number" },
      { key: "method", label: "Method" },
    ],
  },
  "product-categories": {
    title: "Product Categories",
    apiPath: "/api/config/product-categories",
    columns: [{ key: "name", label: "Name" }],
    fields: [{ key: "name", label: "Name" }],
  },
  "cash-roundings": {
    title: "Cash Roundings",
    apiPath: "/api/config/cash-roundings",
    columns: [
      { key: "name", label: "Name" },
      { key: "rounding", label: "Rounding" },
      { key: "strategy", label: "Strategy" },
    ],
    fields: [
      { key: "name", label: "Name" },
      { key: "rounding", label: "Rounding", type: "number" },
      { key: "strategy", label: "Strategy" },
    ],
  },
  "budgetary-positions": {
    title: "Budgetary Positions",
    apiPath: "/api/config/budgetary-positions",
    columns: [{ key: "name", label: "Name" }],
    fields: [{ key: "name", label: "Name" }],
  },
  "analytic-plans": {
    title: "Analytic Plans",
    apiPath: "/api/config/analytic-plans",
    columns: [
      { key: "name", label: "Name" },
      { key: "active", label: "Active", render: (r) => (r.active ? "Yes" : "No") },
    ],
    fields: [
      { key: "name", label: "Name" },
      { key: "active", label: "Active", type: "boolean" },
    ],
  },
  "analytic-distribution-models": {
    title: "Analytic Distribution Models",
    apiPath: "/api/config/analytic-distribution-models",
    columns: [
      { key: "name", label: "Name" },
      {
        key: "analyticAccount",
        label: "Analytic Account",
        render: (r) => r.analyticAccount?.name || "-",
      },
      { key: "percent", label: "Percent" },
    ],
    fields: [
      { key: "name", label: "Name" },
      {
        key: "analyticAccount",
        label: "Analytic Account",
        type: "relation",
        relationApi: "/api/analytic-accounts",
        relationLabel: "name",
        relationCode: "code",
      },
      { key: "percent", label: "Percent", type: "number" },
    ],
  },
  "horizontal-groups": {
    title: "Horizontal Groups",
    subtitle: "Group accounts on financial reports",
    apiPath: "/api/config/horizontal-groups",
    columns: [
      { key: "name", label: "Name" },
      { key: "reportType", label: "Report" },
      { key: "sequence", label: "Sequence" },
      { key: "active", label: "Active", render: (r) => (r.active ? "Yes" : "No") },
    ],
    fields: [
      { key: "name", label: "Name" },
      {
        key: "reportType",
        label: "Report Type",
        type: "select",
        options: [
          { value: "BALANCE_SHEET", label: "Balance Sheet" },
          { value: "PNL", label: "Profit & Loss" },
        ],
      },
      { key: "sequence", label: "Sequence", type: "number" },
      { key: "active", label: "Active", type: "boolean" },
    ],
  },
  "payment-tokens": {
    title: "Payment Tokens",
    subtitle: "Stored customer payment methods",
    apiPath: "/api/config/payment-tokens",
    columns: [
      { key: "partnerName", label: "Partner" },
      { key: "provider", label: "Provider" },
      { key: "paymentMethod", label: "Method" },
      { key: "tokenRef", label: "Token" },
      { key: "active", label: "Active", render: (r) => (r.active ? "Yes" : "No") },
    ],
    fields: [
      { key: "partnerName", label: "Partner Name" },
      { key: "provider", label: "Provider" },
      { key: "paymentMethod", label: "Payment Method" },
      { key: "tokenRef", label: "Token Reference" },
      { key: "active", label: "Active", type: "boolean" },
    ],
  },
  "payment-transactions": {
    title: "Payment Transactions",
    subtitle: "Online payment gateway transactions",
    apiPath: "/api/config/payment-transactions",
    columns: [
      { key: "reference", label: "Reference" },
      { key: "provider", label: "Provider" },
      { key: "partnerName", label: "Partner" },
      { key: "amount", label: "Amount" },
      { key: "state", label: "State" },
      { key: "transactionDate", label: "Date" },
    ],
    fields: [
      { key: "reference", label: "Reference" },
      { key: "provider", label: "Provider" },
      { key: "partnerName", label: "Partner Name" },
      { key: "amount", label: "Amount", type: "number" },
      {
        key: "state",
        label: "State",
        type: "select",
        options: [
          { value: "DRAFT", label: "Draft" },
          { value: "PENDING", label: "Pending" },
          { value: "DONE", label: "Done" },
          { value: "ERROR", label: "Error" },
        ],
      },
      { key: "transactionDate", label: "Date", type: "text" },
    ],
  },
  "online-sync": {
    title: "Online Synchronization",
    subtitle: "Bank feed connections",
    apiPath: "/api/config/online-sync",
    columns: [
      { key: "name", label: "Name" },
      { key: "provider", label: "Provider" },
      { key: "accountNumber", label: "Account #" },
      { key: "active", label: "Active", render: (r) => (r.active ? "Yes" : "No") },
    ],
    fields: [
      { key: "name", label: "Name" },
      { key: "provider", label: "Provider" },
      { key: "accountNumber", label: "Account Number" },
      { key: "active", label: "Active", type: "boolean" },
    ],
  },
  "accounting-reports": {
    title: "Accounting Reports",
    subtitle: "Report layouts and defaults",
    apiPath: "/api/config/accounting-reports",
    columns: [
      { key: "name", label: "Name" },
      { key: "reportType", label: "Type" },
      { key: "active", label: "Active", render: (r) => (r.active ? "Yes" : "No") },
      { key: "note", label: "Note" },
    ],
    fields: [
      { key: "name", label: "Name" },
      {
        key: "reportType",
        label: "Report Type",
        type: "select",
        options: [
          { value: "PNL", label: "Profit & Loss" },
          { value: "BALANCE_SHEET", label: "Balance Sheet" },
          { value: "GENERAL_LEDGER", label: "General Ledger" },
        ],
      },
      { key: "note", label: "Note" },
      { key: "active", label: "Active", type: "boolean" },
    ],
  },
};

export const PLACEHOLDER_PAGES: Record<string, { title: string; description: string }> = {};
