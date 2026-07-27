#!/usr/bin/env node
/**
 * ERP smoke + E2E test — run: npm run test:smoke
 * Requires Docker stack up (frontend :3000 proxies /api to backend).
 */

const BASE = process.env.ERP_BASE_URL || "http://localhost:3000";
const USER = process.env.ERP_USER || "admin";
const PASS = process.env.ERP_PASS || "admin123";

const CONFIG_API_PATHS = [
  "/api/config/payment-terms",
  "/api/config/follow-up-levels",
  "/api/config/bank-accounts",
  "/api/config/reconciliation-models",
  "/api/config/fiscal-positions",
  "/api/config/account-tags",
  "/api/config/account-groups",
  "/api/config/payment-methods",
  "/api/config/payment-providers",
  "/api/config/asset-models",
  "/api/config/product-categories",
  "/api/config/cash-roundings",
  "/api/config/budgetary-positions",
  "/api/config/analytic-plans",
  "/api/config/analytic-distribution-models",
  "/api/config/horizontal-groups",
  "/api/config/payment-tokens",
  "/api/config/payment-transactions",
  "/api/config/online-sync",
  "/api/config/accounting-reports",
];

const CONFIG_PAGE_SLUGS = [
  "payment-terms",
  "follow-up-levels",
  "bank-accounts",
  "reconciliation-models",
  "fiscal-positions",
  "account-tags",
  "account-groups",
  "payment-methods",
  "payment-providers",
  "asset-models",
  "product-categories",
  "cash-roundings",
  "budgetary-positions",
  "analytic-plans",
  "analytic-distribution-models",
  "horizontal-groups",
  "payment-tokens",
  "payment-transactions",
  "online-sync",
  "accounting-reports",
];

const API_GETS = [
  "/api/partners",
  "/api/products",
  "/api/taxes",
  "/api/uom",
  "/api/sale-orders",
  "/api/customer-invoices",
  "/api/customer-invoices?documentType=CREDIT_NOTE",
  "/api/purchase-orders",
  "/api/vendor-bills",
  "/api/vendor-bills?documentType=CREDIT_NOTE",
  "/api/accounts",
  "/api/journals",
  "/api/journal-entries",
  "/api/journal-items",
  "/api/payments",
  "/api/company-settings",
  "/api/onboarding",
  "/api/reports/balance-sheet",
  "/api/reports/profit-loss",
  "/api/reports/trial-balance",
  "/api/reports/general-ledger",
  "/api/reports/aged-receivable",
  "/api/reports/aged-payable",
  "/api/reports/tax-return",
  "/api/audit-events",
  "/api/accounting-periods",
  "/api/analytic-accounts",
  "/api/analytic-lines",
  "/api/budgets",
  "/api/assets",
  "/api/transfer-rules",
  "/api/reconcile/open-items",
  "/api/bank-statements",
  "/api/batch-payments",
  "/api/deferred-schedules",
  "/api/year-end-closings",
  "/api/currencies",
  "/api/exchange-rates",
  "/api/inventory/products",
  "/api/config/fiscal-position-tax-maps",
  "/api/localization/packages",
  ...CONFIG_API_PATHS,
];

const FRONTEND_ROUTES = [
  "/dashboard",
  "/sales",
  "/sales/invoices",
  "/sales/credit-notes",
  "/customers",
  "/purchase",
  "/purchase/bills",
  "/purchase/credit-notes",
  "/vendors",
  "/accounting",
  "/accounting/dashboard",
  "/accounting/journal-items",
  "/accounting/accounts",
  "/accounting/journals",
  "/accounting/reconcile",
  "/accounting/cheat-sheet",
  "/accounting/reports",
  "/accounting/reports/balance-sheet",
  "/accounting/reports/profit-loss",
  "/accounting/reports/trial-balance",
  "/accounting/reports/general-ledger",
  "/accounting/reports/aged-receivable",
  "/accounting/reports/aged-payable",
  "/accounting/reports/tax-return",
  "/accounting/reports/budget-vs-actual",
  "/accounting/bank-reconciliation",
  "/accounting/payments",
  "/accounting/batch-payments",
  "/accounting/transfers",
  "/inventory",
  "/accounting/assets",
  "/accounting/budgets",
  "/accounting/analytic-accounts",
  "/accounting/analytic-items",
  "/accounting/deferred",
  "/accounting/year-end",
  "/accounting/fiscal-periods",
  "/accounting/lock-dates",
  "/products",
  "/partners",
  "/taxes",
  "/uom",
  "/settings",
  "/settings/company",
  "/settings/document-layout",
  "/settings/danger-zone",
  ...CONFIG_PAGE_SLUGS.map((s) => `/settings/${s}`),
];

const results = [];
let token = null;

function today() {
  return new Date().toISOString().slice(0, 10);
}

function record(name, ok, detail = "") {
  results.push({ name, ok, detail });
  const mark = ok ? "PASS" : "FAIL";
  console.log(`  [${mark}] ${name}${detail ? ` — ${detail}` : ""}`);
}

async function rawFetch(method, path, body, auth = true) {
  const headers = { "Content-Type": "application/json" };
  if (auth && token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  let data = null;
  const text = await res.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }
  return { status: res.status, data, ok: res.ok };
}

async function api(method, path, body) {
  const res = await rawFetch(method, path, body, true);
  if (!res.ok) {
    const msg =
      typeof res.data === "object" && res.data?.message
        ? res.data.message
        : `HTTP ${res.status}`;
    throw new Error(msg);
  }
  return res.data;
}

async function apiGet(path) {
  return api("GET", path);
}

async function checkApiGet(path) {
  try {
    await apiGet(path);
    record(`GET ${path}`, true);
  } catch (e) {
    record(`GET ${path}`, false, e.message);
  }
}

async function checkPage(path) {
  try {
    const res = await rawFetch("GET", path, undefined, false);
    record(`PAGE ${path}`, res.status === 200, res.status !== 200 ? `HTTP ${res.status}` : "");
  } catch (e) {
    record(`PAGE ${path}`, false, e.message);
  }
}

function approxZero(n, tolerance = 0.02) {
  return Math.abs(Number(n)) <= tolerance;
}

async function phaseAuth() {
  console.log("\n=== Auth & health ===");

  try {
    const health = await rawFetch("GET", "/api/health", undefined, false);
    record("GET /api/health", health.status === 200);
  } catch (e) {
    record("GET /api/health", false, e.message);
  }

  try {
    const login = await rawFetch("POST", "/api/auth/login", {
      username: USER,
      password: PASS,
    }, false);
    if (login.status !== 200 || !login.data?.token) {
      record("POST /api/auth/login", false, `HTTP ${login.status}`);
      throw new Error("Login failed — cannot continue");
    }
    token = login.data.token;
    record("POST /api/auth/login", true);
  } catch (e) {
    record("POST /api/auth/login", false, e.message);
    throw e;
  }

  try {
    const me = await apiGet("/api/auth/me");
    const isAdmin = me.authenticated && (me.roles || []).includes("ADMIN");
    record("GET /api/auth/me (ADMIN)", isAdmin, isAdmin ? me.username : "not admin");
  } catch (e) {
    record("GET /api/auth/me", false, e.message);
  }

  try {
    const status = await apiGet("/api/admin/reset-data/status");
    record("GET /api/admin/reset-data/status", status.enabled === true);
    return status.enabled === true;
  } catch (e) {
    record("GET /api/admin/reset-data/status", false, e.message);
    return false;
  }
}

async function resetData() {
  console.log("\n=== Reset test data (ALL) ===");
  try {
    await api("POST", "/api/admin/reset-data", { mode: "ALL", confirm: "DELETE" });
    record("POST /api/admin/reset-data ALL", true);
  } catch (e) {
    record("POST /api/admin/reset-data ALL", false, e.message);
  }
}

async function phaseApiSmoke() {
  console.log("\n=== API smoke (GET) ===");
  for (const path of API_GETS) {
    await checkApiGet(path);
  }
}

async function phaseListFilters() {
  console.log("\n=== List filter API ===");
  const draftFilter = encodeURIComponent(JSON.stringify([{ field: "state", op: "eq", value: "DRAFT" }]));

  try {
    const so = await apiGet(`/api/sale-orders?search=SO&filter=${draftFilter}`);
    const items = Array.isArray(so) ? so : so?.items;
    record("GET /api/sale-orders?search&filter", Array.isArray(items));
  } catch (e) {
    record("GET /api/sale-orders?search&filter", false, e.message);
  }

  try {
    const products = await apiGet("/api/products?search=Office");
    const items = Array.isArray(products) ? products : products?.items;
    record("GET /api/products?search", Array.isArray(items));
  } catch (e) {
    record("GET /api/products?search", false, e.message);
  }

  try {
    const terms = await apiGet("/api/config/payment-terms?search=Immediate");
    const items = Array.isArray(terms) ? terms : terms?.items;
    record("GET /api/config/payment-terms?search", Array.isArray(items));
  } catch (e) {
    record("GET /api/config/payment-terms?search", false, e.message);
  }
}

async function phasePageSmoke() {
  console.log("\n=== Frontend page smoke ===");
  for (const path of FRONTEND_ROUTES) {
    await checkPage(path);
  }
}

async function phaseE2E() {
  console.log("\n=== E2E business flow ===");

  let customerId;
  let vendorId;
  let product;
  let saleOrderId;
  let invoiceId;
  let purchaseOrderId;
  let billId;

  try {
    const partners = await apiGet("/api/partners");
    const customer = partners.find((p) => p.customer || p.isCustomer);
    const vendor = partners.find((p) => p.vendor || p.isVendor);
    if (!customer || !vendor) throw new Error("Need seeded customer and vendor partners");
    customerId = customer.id;
    vendorId = vendor.id;
    record("E2E load partners", true, `${customer.name} / ${vendor.name}`);
  } catch (e) {
    record("E2E load partners", false, e.message);
    return;
  }

  try {
    const products = await apiGet("/api/products");
    if (!products.length) throw new Error("No products after seed");
    product = products[0];
    record("E2E load product", true, product.name);
  } catch (e) {
    record("E2E load product", false, e.message);
    return;
  }

  const line = {
    productId: product.id,
    description: product.name,
    quantity: 1,
    unitPrice: Number(product.salePrice) || 100,
    taxId: product.taxId,
  };

  try {
    const so = await api("POST", "/api/sale-orders", {
      partnerId: customerId,
      orderDate: today(),
      lines: [line],
    });
    saleOrderId = so.id;
    record("E2E create sale order", !!saleOrderId, so.name || String(so.id));
  } catch (e) {
    record("E2E create sale order", false, e.message);
    return;
  }

  try {
    const confirmed = await api("POST", `/api/sale-orders/${saleOrderId}/confirm`);
    record("E2E confirm sale order", confirmed.state === "CONFIRMED", confirmed.state);
  } catch (e) {
    record("E2E confirm sale order", false, e.message);
    return;
  }

  try {
    const inv = await api("POST", `/api/sale-orders/${saleOrderId}/invoice`);
    invoiceId = inv.id;
    record("E2E invoice from SO", !!invoiceId, inv.name);
  } catch (e) {
    record("E2E invoice from SO", false, e.message);
    return;
  }

  try {
    const posted = await api("POST", `/api/customer-invoices/${invoiceId}/post`);
    record("E2E post customer invoice", posted.state === "POSTED", posted.state);
  } catch (e) {
    record("E2E post customer invoice", false, e.message);
    return;
  }

  // Optional SA/ZATCA QR check when localization package is sa
  try {
    const settings = await apiGet("/api/company-settings");
    const inv = await apiGet(`/api/customer-invoices/${invoiceId}`);
    if (settings?.fiscalLocalizationPackage === "sa") {
      const qrOk =
        typeof inv.zatcaQrBase64 === "string" &&
        inv.zatcaQrBase64.startsWith("data:image/png;base64,");
      record("E2E ZATCA QR when SA", qrOk, qrOk ? "QR present" : "missing QR");
    } else {
      record("E2E ZATCA QR when SA", true, "skipped (generic pack)");
    }
  } catch (e) {
    record("E2E ZATCA QR when SA", false, e.message);
  }

  const poLine = {
    productId: product.id,
    description: product.name,
    quantity: 1,
    unitPrice: Number(product.costPrice) || 50,
    taxId: product.taxId,
  };

  try {
    const po = await api("POST", "/api/purchase-orders", {
      partnerId: vendorId,
      orderDate: today(),
      lines: [poLine],
    });
    purchaseOrderId = po.id;
    record("E2E create purchase order", !!purchaseOrderId, po.name);
  } catch (e) {
    record("E2E create purchase order", false, e.message);
    return;
  }

  try {
    const confirmed = await api("POST", `/api/purchase-orders/${purchaseOrderId}/confirm`);
    record("E2E confirm purchase order", confirmed.state === "CONFIRMED", confirmed.state);
  } catch (e) {
    record("E2E confirm purchase order", false, e.message);
    return;
  }

  try {
    const bill = await api("POST", `/api/purchase-orders/${purchaseOrderId}/bill`);
    billId = bill.id;
    record("E2E bill from PO", !!billId, bill.name);
  } catch (e) {
    record("E2E bill from PO", false, e.message);
    return;
  }

  try {
    const posted = await api("POST", `/api/vendor-bills/${billId}/post`);
    record("E2E post vendor bill", posted.state === "POSTED", posted.state);
  } catch (e) {
    record("E2E post vendor bill", false, e.message);
    return;
  }

  try {
    const paidInv = await api("POST", `/api/customer-invoices/${invoiceId}/pay`, {});
    record("E2E pay customer invoice", paidInv.state === "PAID", paidInv.state);
  } catch (e) {
    record("E2E pay customer invoice", false, e.message);
  }

  try {
    const paidBill = await api("POST", `/api/vendor-bills/${billId}/pay`, {});
    record("E2E pay vendor bill", paidBill.state === "PAID", paidBill.state);
  } catch (e) {
    record("E2E pay vendor bill", false, e.message);
  }

  try {
    const entries = await apiGet("/api/journal-entries");
    const ok = entries.length >= 4;
    record("E2E journal entries count >= 4", ok, `count=${entries.length}`);
  } catch (e) {
    record("E2E journal entries count", false, e.message);
  }

  try {
    const tb = await apiGet("/api/reports/trial-balance");
    const ok = approxZero(tb.total);
    record("E2E trial balance balanced", ok, `total=${tb.total}`);
  } catch (e) {
    record("E2E trial balance", false, e.message);
  }

  try {
    const pnl = await apiGet("/api/reports/profit-loss");
    const ok = Array.isArray(pnl.sections) && pnl.sections.length >= 2;
    record("E2E profit & loss sections", ok, `sections=${pnl.sections?.length ?? 0}`);
  } catch (e) {
    record("E2E profit & loss", false, e.message);
  }

  try {
    const bs = await apiGet("/api/reports/balance-sheet");
    const ok = approxZero(bs.total);
    record("E2E balance sheet balanced", ok, `assets-liabEquity=${bs.total}`);
  } catch (e) {
    record("E2E balance sheet", false, e.message);
  }

  try {
    const aa = await api("POST", "/api/analytic-accounts", {
      code: "SMK",
      name: "Smoke Test CC",
      active: true,
    });
    record("E2E create analytic account", !!aa.id, aa.name);
  } catch (e) {
    record("E2E create analytic account", false, e.message);
  }

  try {
    const budget = await api("POST", "/api/budgets", {
      name: "Smoke Budget",
      dateFrom: today(),
      dateTo: `${new Date().getFullYear()}-12-31`,
      lines: [],
    });
    record("E2E create budget", !!budget.id, budget.name);
  } catch (e) {
    record("E2E create budget", false, e.message);
  }
}

function printSummary() {
  const passed = results.filter((r) => r.ok).length;
  const failed = results.filter((r) => !r.ok);
  console.log("\n========================================");
  console.log(`SUMMARY: ${passed}/${results.length} passed, ${failed.length} failed`);
  console.log(`Base URL: ${BASE}`);
  if (failed.length) {
    console.log("\nFailed checks:");
    for (const f of failed) {
      console.log(`  - ${f.name}${f.detail ? `: ${f.detail}` : ""}`);
    }
  }
  console.log("========================================\n");
}

async function main() {
  console.log(`ERP smoke test → ${BASE}`);
  const start = Date.now();

  try {
    const resetEnabled = await phaseAuth();
    if (resetEnabled) {
      await resetData();
    } else {
      console.log("\n  (skip reset — dev reset API disabled)");
    }
    await phaseApiSmoke();
    await phaseListFilters();
    await phasePageSmoke();
    await phaseE2E();
  } catch (e) {
    console.error("\nFatal:", e.message);
  }

  printSummary();
  const elapsed = ((Date.now() - start) / 1000).toFixed(1);
  console.log(`Completed in ${elapsed}s`);

  const failed = results.some((r) => !r.ok);
  process.exit(failed ? 1 : 0);
}

main();
