import { CONFIG_PAGES, ConfigPageDef, FieldDef } from "@/lib/settings-nav";
import { FilterableField, SearchViewConfig } from "@/lib/search-view";

const stateField = (options: string[]): FilterableField => ({
  key: "state",
  label: "Status",
  type: "enum",
  options,
});

export const saleOrdersSearchView: SearchViewConfig = {
  id: "sale-orders",
  placeholder: "Search number, customer, date, salesperson, status…",
  searchFields: ["name", "partnerName", "orderDate", "salesperson", "state"],
  filterableFields: [
    stateField(["DRAFT", "CONFIRMED", "SALE", "DONE", "CANCEL", "CANCELLED", "SENT"]),
    { key: "partnerName", label: "Customer", type: "string" },
    { key: "orderDate", label: "Order Date", type: "date" },
  ],
  presets: [
    { label: "Draft", rules: [{ field: "state", op: "eq", value: "DRAFT" }] },
    {
      label: "Confirmed",
      rules: [{ field: "state", op: "in", value: ["CONFIRMED", "SALE", "DONE"] }],
    },
    {
      label: "Cancelled",
      rules: [{ field: "state", op: "in", value: ["CANCEL", "CANCELLED"] }],
    },
  ],
  groupBy: [
    { field: "partnerName", label: "Customer" },
    { field: "state", label: "Status" },
  ],
};

export const purchaseOrdersSearchView: SearchViewConfig = {
  id: "purchase-orders",
  placeholder: "Search number, vendor, date, status…",
  searchFields: ["name", "partnerName", "orderDate", "state"],
  filterableFields: [
    stateField(["DRAFT", "CONFIRMED", "PURCHASE", "DONE", "CANCEL", "CANCELLED"]),
    { key: "partnerName", label: "Vendor", type: "string" },
    { key: "orderDate", label: "Order Date", type: "date" },
  ],
  presets: [
    { label: "Draft", rules: [{ field: "state", op: "eq", value: "DRAFT" }] },
    {
      label: "Confirmed",
      rules: [{ field: "state", op: "in", value: ["CONFIRMED", "PURCHASE", "DONE"] }],
    },
    { label: "Cancelled", rules: [{ field: "state", op: "in", value: ["CANCEL", "CANCELLED"] }] },
  ],
  groupBy: [
    { field: "partnerName", label: "Vendor" },
    { field: "state", label: "Status" },
  ],
};

export const customerInvoicesSearchView: SearchViewConfig = {
  id: "customer-invoices",
  placeholder: "Search number, customer, date, status…",
  searchFields: ["name", "partnerName", "invoiceDate", "state", "amountTotal"],
  filterableFields: [
    stateField(["DRAFT", "POSTED", "PAID", "CANCEL"]),
    { key: "partnerName", label: "Customer", type: "string" },
    { key: "invoiceDate", label: "Invoice Date", type: "date" },
  ],
  presets: [
    { label: "Draft", rules: [{ field: "state", op: "eq", value: "DRAFT" }] },
    { label: "Posted", rules: [{ field: "state", op: "eq", value: "POSTED" }] },
    { label: "Paid", rules: [{ field: "state", op: "eq", value: "PAID" }] },
  ],
  groupBy: [
    { field: "partnerName", label: "Customer" },
    { field: "state", label: "Status" },
  ],
};

export const vendorBillsSearchView: SearchViewConfig = {
  id: "vendor-bills",
  placeholder: "Search number, vendor, date, status…",
  searchFields: ["name", "partnerName", "billDate", "state", "amountTotal"],
  filterableFields: [
    stateField(["DRAFT", "POSTED", "PAID", "CANCEL"]),
    { key: "partnerName", label: "Vendor", type: "string" },
    { key: "billDate", label: "Bill Date", type: "date" },
  ],
  presets: [
    { label: "Draft", rules: [{ field: "state", op: "eq", value: "DRAFT" }] },
    { label: "Posted", rules: [{ field: "state", op: "eq", value: "POSTED" }] },
    { label: "Paid", rules: [{ field: "state", op: "eq", value: "PAID" }] },
  ],
  groupBy: [
    { field: "partnerName", label: "Vendor" },
    { field: "state", label: "Status" },
  ],
};

export const partnersSearchView: SearchViewConfig = {
  id: "partners",
  placeholder: "Search name, email, phone, city, tax ID…",
  searchFields: ["name", "englishName", "email", "phone", "mobile", "city", "vat", "country"],
  filterableFields: [
    { key: "customer", label: "Customer", type: "boolean" },
    { key: "vendor", label: "Vendor", type: "boolean" },
    { key: "city", label: "City", type: "string" },
    { key: "country", label: "Country", type: "string" },
  ],
  presets: [
    { label: "Customers", rules: [{ field: "customer", op: "eq", value: true }] },
    { label: "Vendors", rules: [{ field: "vendor", op: "eq", value: true }] },
  ],
  groupBy: [
    { field: "city", label: "City" },
    { field: "country", label: "Country" },
  ],
};

export const productsSearchView: SearchViewConfig = {
  id: "products",
  placeholder: "Search name, SKU, tax, UoM…",
  searchFields: ["name", "sku", "taxName", "uomName", "categoryName"],
  filterableFields: [
    { key: "storable", label: "Storable", type: "boolean" },
    { key: "type", label: "Type", type: "enum", options: ["PRODUCT", "SERVICE", "CONSU"] },
    { key: "categoryName", label: "Category", type: "string" },
  ],
  presets: [
    { label: "Storable", rules: [{ field: "storable", op: "eq", value: true }] },
    { label: "Services", rules: [{ field: "type", op: "eq", value: "SERVICE" }] },
  ],
  groupBy: [{ field: "categoryName", label: "Category" }],
};

export const taxesSearchView: SearchViewConfig = {
  id: "taxes",
  placeholder: "Search name, rate…",
  searchFields: ["name", "rate", "type"],
  filterableFields: [{ key: "type", label: "Type", type: "string" }],
};

export const uomSearchView: SearchViewConfig = {
  id: "uom",
  placeholder: "Search name, code…",
  searchFields: ["name", "code"],
};

export const accountsSearchView: SearchViewConfig = {
  id: "accounts",
  placeholder: "Search code, name, type…",
  searchFields: ["code", "name", "accountType", "groupName"],
  filterableFields: [
    { key: "accountType", label: "Type", type: "string" },
    { key: "deprecated", label: "Deprecated", type: "boolean" },
  ],
  presets: [
    { label: "Active", rules: [{ field: "deprecated", op: "eq", value: false }] },
    { label: "Deprecated", rules: [{ field: "deprecated", op: "eq", value: true }] },
  ],
  groupBy: [{ field: "accountType", label: "Type" }],
};

export const journalsSearchView: SearchViewConfig = {
  id: "journals",
  placeholder: "Search code, name, type…",
  searchFields: ["code", "name", "type"],
  filterableFields: [
    {
      key: "type",
      label: "Type",
      type: "enum",
      options: ["SALE", "PURCHASE", "BANK", "CASH", "GENERAL"],
    },
  ],
  groupBy: [{ field: "type", label: "Type" }],
};

export const journalEntriesSearchView: SearchViewConfig = {
  id: "journal-entries",
  placeholder: "Search number, journal, date, state…",
  searchFields: ["name", "journalName", "entryDate", "state", "ref"],
  filterableFields: [
    stateField(["DRAFT", "POSTED", "CANCEL"]),
    { key: "journalName", label: "Journal", type: "string" },
    { key: "entryDate", label: "Date", type: "date" },
  ],
  presets: [
    { label: "Draft", rules: [{ field: "state", op: "eq", value: "DRAFT" }] },
    { label: "Posted", rules: [{ field: "state", op: "eq", value: "POSTED" }] },
  ],
  groupBy: [
    { field: "journalName", label: "Journal" },
    { field: "state", label: "Status" },
  ],
};

export const journalItemsSearchView: SearchViewConfig = {
  id: "journal-items",
  placeholder: "Search account, partner, label, entry…",
  searchFields: ["accountCode", "accountName", "partnerName", "label", "entryName", "entryDate"],
  filterableFields: [
    { key: "accountName", label: "Account", type: "string" },
    { key: "journalName", label: "Journal", type: "string" },
    { key: "entryDate", label: "Date", type: "date" },
  ],
  groupBy: [
    { field: "accountName", label: "Account" },
    { field: "partnerName", label: "Partner" },
  ],
};

export const paymentsSearchView: SearchViewConfig = {
  id: "payments",
  placeholder: "Search partner, journal, memo, status…",
  searchFields: ["partnerName", "journalName", "memo", "state", "paymentType", "name"],
  filterableFields: [
    stateField(["DRAFT", "POSTED", "CANCEL"]),
    {
      key: "paymentType",
      label: "Type",
      type: "enum",
      options: ["INBOUND", "OUTBOUND"],
    },
  ],
  presets: [
    { label: "Inbound", rules: [{ field: "paymentType", op: "eq", value: "INBOUND" }] },
    { label: "Outbound", rules: [{ field: "paymentType", op: "eq", value: "OUTBOUND" }] },
    { label: "Draft", rules: [{ field: "state", op: "eq", value: "DRAFT" }] },
  ],
  groupBy: [
    { field: "partnerName", label: "Partner" },
    { field: "state", label: "Status" },
  ],
};

export const budgetsSearchView: SearchViewConfig = {
  id: "budgets",
  placeholder: "Search name, state…",
  searchFields: ["name", "state", "dateFrom", "dateTo"],
  filterableFields: [stateField(["DRAFT", "CONFIRMED", "DONE", "CANCEL"])],
  groupBy: [{ field: "state", label: "Status" }],
};

export const assetsSearchView: SearchViewConfig = {
  id: "assets",
  placeholder: "Search name, model, group…",
  searchFields: ["name", "modelName", "groupName", "state", "partnerName"],
  filterableFields: [stateField(["DRAFT", "OPEN", "CLOSE"])],
  groupBy: [{ field: "state", label: "Status" }],
};

export const analyticAccountsSearchView: SearchViewConfig = {
  id: "analytic-accounts",
  placeholder: "Search code, name…",
  searchFields: ["code", "name"],
};

export const analyticItemsSearchView: SearchViewConfig = {
  id: "analytic-items",
  placeholder: "Search account, partner, label…",
  searchFields: ["analyticAccountName", "partnerName", "label", "entryDate"],
  groupBy: [{ field: "analyticAccountName", label: "Analytic Account" }],
};

export const transfersSearchView: SearchViewConfig = {
  id: "transfers",
  placeholder: "Search name, accounts…",
  searchFields: ["name", "sourceAccountName", "destAccountName", "state"],
  filterableFields: [stateField(["DRAFT", "POSTED"])],
};

export const reconcileSearchView: SearchViewConfig = {
  id: "reconcile",
  placeholder: "Search partner, entry, label…",
  searchFields: ["partnerName", "entryName", "label", "accountName"],
  groupBy: [{ field: "partnerName", label: "Partner" }],
};

export const inventorySearchView: SearchViewConfig = {
  id: "inventory",
  placeholder: "Search product, SKU…",
  searchFields: ["name", "sku"],
  filterableFields: [{ key: "storable", label: "Storable", type: "boolean" }],
  presets: [{ label: "Storable", rules: [{ field: "storable", op: "eq", value: true }] }],
};

export const batchPaymentsSearchView: SearchViewConfig = {
  id: "batch-payments",
  placeholder: "Search name, type, status…",
  searchFields: ["name", "paymentType", "state", "paymentDate"],
  filterableFields: [
    stateField(["DRAFT", "CONFIRMED", "SENT", "RECONCILED"]),
    { key: "paymentType", label: "Type", type: "enum", options: ["INBOUND", "OUTBOUND"] },
  ],
  groupBy: [{ field: "state", label: "Status" }],
};

export const deferredSearchView: SearchViewConfig = {
  id: "deferred",
  placeholder: "Search name, type, state…",
  searchFields: ["name", "scheduleType", "state", "startDate"],
  filterableFields: [stateField(["DRAFT", "RUNNING", "DONE"])],
};

export const bankStatementsSearchView: SearchViewConfig = {
  id: "bank-statements",
  placeholder: "Search journal, reference…",
  searchFields: ["name", "journalName", "reference", "statementDate"],
  groupBy: [{ field: "journalName", label: "Journal" }],
};

function fieldToFilterable(f: FieldDef): FilterableField | null {
  if (f.type === "boolean") return { key: f.key, label: f.label, type: "boolean" };
  if (f.type === "number") return { key: f.key, label: f.label, type: "number" };
  if (f.type === "select" && f.options)
    return {
      key: f.key,
      label: f.label,
      type: "enum",
      options: f.options.map((o) => o.value),
    };
  if (f.type === "relation") return { key: `${f.key}.name`, label: f.label, type: "string" };
  return { key: f.key, label: f.label, type: "string" };
}

export function configPageSearchView(slug: string, config: ConfigPageDef): SearchViewConfig {
  const searchFields = [
    ...config.columns.map((c) => c.key),
    ...config.fields.filter((f) => f.type !== "boolean").map((f) => (f.type === "relation" ? `${f.key}.name` : f.key)),
  ];
  const filterableFields = config.fields
    .map(fieldToFilterable)
    .filter(Boolean) as FilterableField[];
  const hasActive = config.fields.some((f) => f.key === "active" || f.key === "enabled");
  const presets = hasActive
    ? [
        { label: "Active", rules: [{ field: "active", op: "eq" as const, value: true }] },
        { label: "Inactive", rules: [{ field: "active", op: "eq" as const, value: false }] },
      ]
    : config.fields.some((f) => f.key === "enabled")
      ? [
          { label: "Enabled", rules: [{ field: "enabled", op: "eq" as const, value: true }] },
          { label: "Disabled", rules: [{ field: "enabled", op: "eq" as const, value: false }] },
        ]
      : undefined;

  return {
    id: `config-${slug}`,
    placeholder: `Search ${config.title.toLowerCase()}…`,
    searchFields: [...new Set(searchFields)],
    filterableFields,
    presets,
  };
}

export const SEARCH_VIEW_CONFIGS: Record<string, SearchViewConfig> = {
  "sale-orders": saleOrdersSearchView,
  "purchase-orders": purchaseOrdersSearchView,
  "customer-invoices": customerInvoicesSearchView,
  "vendor-bills": vendorBillsSearchView,
  partners: partnersSearchView,
  products: productsSearchView,
  taxes: taxesSearchView,
  uom: uomSearchView,
  accounts: accountsSearchView,
  journals: journalsSearchView,
  "journal-entries": journalEntriesSearchView,
  "journal-items": journalItemsSearchView,
  payments: paymentsSearchView,
  budgets: budgetsSearchView,
  assets: assetsSearchView,
  "analytic-accounts": analyticAccountsSearchView,
  "analytic-items": analyticItemsSearchView,
  transfers: transfersSearchView,
  reconcile: reconcileSearchView,
  inventory: inventorySearchView,
  "batch-payments": batchPaymentsSearchView,
  deferred: deferredSearchView,
  "bank-statements": bankStatementsSearchView,
};

for (const [slug] of Object.entries(CONFIG_PAGES)) {
  SEARCH_VIEW_CONFIGS[`config-${slug}`] = configPageSearchView(slug, CONFIG_PAGES[slug]);
}

export function getSearchViewConfig(id: string): SearchViewConfig {
  return SEARCH_VIEW_CONFIGS[id] ?? {
    id,
    searchFields: ["name"],
    placeholder: "Search…",
  };
}
