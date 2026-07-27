#!/usr/bin/env node
/**
 * Full CRUD acceptance tests — run: npm run test:crud
 * Requires Docker stack (frontend :3000 proxies /api).
 * Covers config, masterdata, accounting entities, and draft sales/purchase docs.
 */

const BASE = process.env.ERP_BASE_URL || "http://localhost:3000";
const USER = process.env.ERP_USER || "admin";
const PASS = process.env.ERP_PASS || "admin123";

const results = [];
let adminToken = null;
const stamp = Date.now().toString(36);

function today() {
  return new Date().toISOString().slice(0, 10);
}

function yearEnd() {
  return `${new Date().getFullYear()}-12-31`;
}

function uniq(slug) {
  return `CRUD-T-${stamp}-${slug}`;
}

function record(id, ok, detail = "") {
  results.push({ name: id, ok, detail });
  console.log(`  [${ok ? "PASS" : "FAIL"}] ${id}${detail ? ` — ${detail}` : ""}`);
}

async function rawFetch(method, path, body, token) {
  const headers = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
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

async function login(user, pass) {
  const res = await rawFetch("POST", "/api/auth/login", { username: user, password: pass }, null);
  if (!res.ok || !res.data?.token) throw new Error(`Login failed for ${user}`);
  return res.data.token;
}

async function api(method, path, body, token = adminToken) {
  const res = await rawFetch(method, path, body, token);
  if (!res.ok) {
    const msg =
      typeof res.data === "object" && res.data?.message ? res.data.message : `HTTP ${res.status}`;
    const err = new Error(msg);
    err.status = res.status;
    throw err;
  }
  return res.data;
}

function asList(data) {
  if (Array.isArray(data)) return data;
  if (data && Array.isArray(data.items)) return data.items;
  return [];
}

function listHasId(list, id) {
  return asList(list).some((row) => row && Number(row.id) === Number(id));
}

async function resetAll() {
  await api("POST", "/api/admin/reset-data", { mode: "ALL", confirm: "DELETE" });
}

/**
 * Generic CRUD cycle: POST → GET list (+ optional get-by-id) → PUT → DELETE → verify gone.
 */
async function crudCycle(label, opts) {
  const {
    basePath,
    listPath,
    createBody,
    updatePatch,
    getById = false,
    matchField = "name",
    expectedAfterUpdate,
  } = opts;
  const listUrl = listPath || basePath;

  try {
    const created = await api("POST", basePath, createBody);
    if (!created?.id) {
      record(label, false, "create returned no id");
      return null;
    }

    const listed = await api("GET", listUrl);
    if (!listHasId(listed, created.id)) {
      record(label, false, `create ok id=${created.id} but missing from list`);
      return null;
    }

    if (getById) {
      const one = await api("GET", `${basePath}/${created.id}`);
      if (!one || Number(one.id) !== Number(created.id)) {
        record(label, false, "get-by-id failed");
        return null;
      }
    }

    const updated = await api("PUT", `${basePath}/${created.id}`, {
      ...created,
      ...updatePatch,
    });
    const expectVal =
      expectedAfterUpdate !== undefined
        ? expectedAfterUpdate
        : updatePatch[matchField];
    if (expectVal !== undefined && updated?.[matchField] !== expectVal) {
      const after =
        getById
          ? await api("GET", `${basePath}/${created.id}`)
          : asList(await api("GET", listUrl)).find((r) => Number(r.id) === Number(created.id));
      if (!after || after[matchField] !== expectVal) {
        record(label, false, `update did not stick (${matchField}=${after?.[matchField]})`);
        return null;
      }
    }

    await api("DELETE", `${basePath}/${created.id}`);
    const afterDelete = await api("GET", listUrl);
    if (listHasId(afterDelete, created.id)) {
      record(label, false, `delete left id=${created.id} in list`);
      return null;
    }

    if (getById) {
      const res = await rawFetch("GET", `${basePath}/${created.id}`, undefined, adminToken);
      if (res.ok) {
        record(label, false, "get-by-id still ok after delete");
        return null;
      }
    }

    record(label, true, `id=${created.id}`);
    return created.id;
  } catch (e) {
    record(label, false, e.message);
    return null;
  }
}

async function runConfigCrud() {
  console.log("\n=== Config CRUD ===");
  const n = (slug) => uniq(slug);

  const configs = [
    {
      slug: "payment-terms",
      create: () => ({ name: n("pt"), days: 7 }),
      update: { days: 14 },
      matchField: "days",
      expectedAfterUpdate: 14,
    },
    {
      slug: "follow-up-levels",
      create: () => ({ name: n("ful"), delayDays: 15, action: "EMAIL" }),
      update: { delayDays: 30 },
      matchField: "delayDays",
      expectedAfterUpdate: 30,
    },
    {
      slug: "bank-accounts",
      create: () => ({ name: n("bank") }),
      update: (c) => ({ name: `${c.name}-U` }),
    },
    {
      slug: "reconciliation-models",
      create: () => ({ name: n("recon") }),
      update: (c) => ({ name: `${c.name}-U` }),
    },
    {
      slug: "fiscal-positions",
      create: () => ({ name: n("fp"), note: "crud", active: true }),
      update: (c) => ({ name: `${c.name}-U` }),
    },
    {
      slug: "account-tags",
      create: () => ({ name: n("tag"), color: "#336699" }),
      update: (c) => ({ name: `${c.name}-U` }),
    },
    {
      slug: "account-groups",
      create: () => ({ name: n("ag"), codeStart: "9000", codeEnd: "9099" }),
      update: (c) => ({ name: `${c.name}-U` }),
    },
    {
      slug: "payment-methods",
      create: () => ({ name: n("pm"), code: `pm-${stamp}`, paymentType: "INBOUND" }),
      update: (c) => ({ name: `${c.name}-U` }),
    },
    {
      slug: "payment-providers",
      create: () => ({ name: n("pp"), providerCode: `prov-${stamp}` }),
      update: (c) => ({ name: `${c.name}-U` }),
    },
    {
      slug: "asset-models",
      create: () => ({ name: n("am"), method: "LINEAR", depreciationMonths: 36 }),
      update: (c) => ({ name: `${c.name}-U` }),
    },
    {
      slug: "product-categories",
      create: () => ({ name: n("pcat") }),
      update: (c) => ({ name: `${c.name}-U` }),
    },
    {
      slug: "cash-roundings",
      create: () => ({ name: n("cr"), rounding: 0.05 }),
      update: (c) => ({ name: `${c.name}-U` }),
    },
    {
      slug: "budgetary-positions",
      create: () => ({ name: n("bp") }),
      update: (c) => ({ name: `${c.name}-U` }),
    },
    {
      slug: "analytic-plans",
      create: () => ({ name: n("ap"), active: true }),
      update: (c) => ({ name: `${c.name}-U` }),
    },
    {
      slug: "horizontal-groups",
      create: () => ({ name: n("hg"), reportType: "BALANCE_SHEET", sequence: 99 }),
      update: (c) => ({ name: `${c.name}-U` }),
    },
    {
      slug: "payment-tokens",
      create: () => ({ partnerName: n("ptok"), provider: "stripe", tokenRef: `tok-${stamp}` }),
      update: (c) => ({ partnerName: `${c.partnerName}-U` }),
      matchField: "partnerName",
    },
    {
      slug: "payment-transactions",
      create: () => ({ reference: n("ptx"), amount: 10, provider: "stripe", state: "DRAFT" }),
      update: (c) => ({ reference: `${c.reference}-U` }),
      matchField: "reference",
    },
    {
      slug: "online-sync",
      create: () => ({ name: n("os"), provider: "plaid", active: true }),
      update: (c) => ({ name: `${c.name}-U` }),
    },
    {
      slug: "accounting-reports",
      create: () => ({ name: n("ar"), reportType: "PROFIT_LOSS", active: true }),
      update: (c) => ({ name: `${c.name}-U` }),
    },
  ];

  for (const cfg of configs) {
    const createBody = cfg.create();
    const updatePatch =
      typeof cfg.update === "function" ? cfg.update(createBody) : { ...createBody, ...cfg.update };
    await crudCycle(`CRUD-CFG-${cfg.slug}`, {
      basePath: `/api/config/${cfg.slug}`,
      createBody,
      updatePatch,
      matchField: cfg.matchField || "name",
      expectedAfterUpdate: cfg.expectedAfterUpdate ?? updatePatch[cfg.matchField || "name"],
    });
  }

  // analytic-distribution-models needs an analytic account FK
  try {
    const aa = await api("POST", "/api/analytic-accounts", {
      name: n("aa-for-adm"),
      code: `AA${stamp}`.slice(0, 12),
    });
    const createBody = {
      name: n("adm"),
      analyticAccount: { id: aa.id },
      percent: 100,
    };
    await crudCycle("CRUD-CFG-analytic-distribution-models", {
      basePath: "/api/config/analytic-distribution-models",
      createBody,
      updatePatch: { ...createBody, name: `${createBody.name}-U` },
      matchField: "name",
      expectedAfterUpdate: `${createBody.name}-U`,
    });
    // cleanup leftover analytic account if still present
    try {
      await api("DELETE", `/api/analytic-accounts/${aa.id}`);
    } catch {
      /* ignore */
    }
  } catch (e) {
    record("CRUD-CFG-analytic-distribution-models", false, e.message);
  }
}

async function runMasterdataCrud() {
  console.log("\n=== Master data CRUD ===");

  await crudCycle("CRUD-MD-partners", {
    basePath: "/api/partners",
    createBody: { name: uniq("partner"), customer: true, vendor: false },
    updatePatch: { name: uniq("partner-U"), customer: true },
    getById: true,
    matchField: "name",
  });

  await crudCycle("CRUD-MD-taxes", {
    basePath: "/api/taxes",
    createBody: { name: uniq("tax"), rate: 12 },
    updatePatch: { name: uniq("tax-U"), rate: 12 },
    matchField: "name",
  });

  await crudCycle("CRUD-MD-uom", {
    basePath: "/api/uom",
    createBody: { name: uniq("uom"), code: `U${stamp}`.slice(0, 8) },
    updatePatch: { name: uniq("uom-U"), code: `U${stamp}`.slice(0, 8) },
    matchField: "name",
  });

  try {
    const taxes = asList(await api("GET", "/api/taxes"));
    const uoms = asList(await api("GET", "/api/uom"));
    const createBody = {
      name: uniq("product"),
      sku: `SKU-${stamp}`,
      salePrice: 25,
      costPrice: 10,
      taxId: taxes[0]?.id,
      uomId: uoms[0]?.id,
    };
    await crudCycle("CRUD-MD-products", {
      basePath: "/api/products",
      createBody,
      updatePatch: { ...createBody, name: uniq("product-U"), salePrice: 30 },
      getById: true,
      matchField: "name",
    });
  } catch (e) {
    record("CRUD-MD-products", false, e.message);
  }
}

async function runAccountingCrud() {
  console.log("\n=== Accounting CRUD ===");

  await crudCycle("CRUD-ACC-accounts", {
    basePath: "/api/accounts",
    listPath: "/api/accounts/raw",
    createBody: { code: `9${stamp}`.slice(0, 10), name: uniq("acct"), type: "Income" },
    updatePatch: { code: `9${stamp}`.slice(0, 10), name: uniq("acct-U"), type: "Income" },
    matchField: "name",
  });

  await crudCycle("CRUD-ACC-journals", {
    basePath: "/api/journals",
    createBody: { code: `J${stamp}`.slice(0, 8), name: uniq("jnl"), type: "GENERAL" },
    updatePatch: { code: `J${stamp}`.slice(0, 8), name: uniq("jnl-U"), type: "GENERAL" },
    matchField: "name",
  });

  await crudCycle("CRUD-ACC-analytic-accounts", {
    basePath: "/api/analytic-accounts",
    createBody: { name: uniq("aa"), code: `A${stamp}`.slice(0, 10) },
    updatePatch: { name: uniq("aa-U"), code: `A${stamp}`.slice(0, 10) },
    matchField: "name",
  });

  // Transfer rules need journal + two accounts
  try {
    const journals = asList(await api("GET", "/api/journals"));
    const accounts = asList(await api("GET", "/api/accounts/raw"));
    const j = journals[0];
    const a1 = accounts[0];
    const a2 = accounts[1] || accounts[0];
    if (!j || !a1) throw new Error("missing journal/accounts seed");
    const createBody = {
      name: uniq("tr"),
      journal: { id: j.id },
      sourceAccount: { id: a1.id },
      destAccount: { id: a2.id },
      amount: 100,
      active: true,
      frequency: "MANUAL",
    };
    await crudCycle("CRUD-ACC-transfer-rules", {
      basePath: "/api/transfer-rules",
      createBody,
      updatePatch: { ...createBody, name: uniq("tr-U") },
      matchField: "name",
    });
  } catch (e) {
    record("CRUD-ACC-transfer-rules", false, e.message);
  }

  // Budgets (stay DRAFT)
  try {
    const accounts = asList(await api("GET", "/api/accounts/raw"));
    const acct = accounts.find((a) => /income|expense|revenue/i.test(a.type || "")) || accounts[0];
    const createBody = {
      name: uniq("budget"),
      dateFrom: `${new Date().getFullYear()}-01-01`,
      dateTo: yearEnd(),
      lines: acct ? [{ accountId: acct.id, plannedAmount: 1000 }] : [],
    };
    await crudCycle("CRUD-ACC-budgets", {
      basePath: "/api/budgets",
      createBody,
      updatePatch: { ...createBody, name: uniq("budget-U") },
      matchField: "name",
    });
  } catch (e) {
    record("CRUD-ACC-budgets", false, e.message);
  }

  // Assets (stay DRAFT)
  await crudCycle("CRUD-ACC-assets", {
    basePath: "/api/assets",
    createBody: {
      name: uniq("asset"),
      purchaseValue: 1200,
      acquisitionDate: today(),
    },
    updatePatch: {
      name: uniq("asset-U"),
      purchaseValue: 1500,
      acquisitionDate: today(),
    },
    getById: true,
    matchField: "name",
  });

  // Company settings — update only
  try {
    const settings = await api("GET", "/api/company-settings");
    const marker = `CRUD-VAT-${stamp}`;
    const updated = await api("PUT", "/api/company-settings", {
      ...settings,
      vat: marker,
      companyName: settings.companyName || "YourCompany",
    });
    const ok = updated.vat === marker;
    // restore
    await api("PUT", "/api/company-settings", {
      ...updated,
      vat: settings.vat,
    });
    record("CRUD-ACC-company-settings", ok, ok ? "PUT round-trip" : "vat not updated");
  } catch (e) {
    record("CRUD-ACC-company-settings", false, e.message);
  }

  // Fiscal position tax maps — POST + DELETE (no PUT)
  try {
    let taxes = asList(await api("GET", "/api/taxes"));
    if (taxes.length < 2) {
      await api("POST", "/api/taxes", { name: uniq("map-src"), rate: 1 });
      await api("POST", "/api/taxes", { name: uniq("map-dst"), rate: 2 });
      taxes = asList(await api("GET", "/api/taxes"));
    }
    const fps = asList(await api("GET", "/api/config/fiscal-positions"));
    let fp = fps[0];
    if (!fp) {
      fp = await api("POST", "/api/config/fiscal-positions", {
        name: uniq("fp-map"),
        active: true,
      });
    }
    if (taxes.length < 2) {
      record("CRUD-ACC-fiscal-position-tax-maps", false, "need 2 taxes");
    } else {
      const created = await api("POST", "/api/config/fiscal-position-tax-maps", {
        fiscalPosition: { id: fp.id },
        sourceTax: { id: taxes[0].id },
        destinationTax: { id: taxes[1].id },
      });
      const listed = asList(await api("GET", "/api/config/fiscal-position-tax-maps"));
      const found = listHasId(listed, created.id);
      await api("DELETE", `/api/config/fiscal-position-tax-maps/${created.id}`);
      const after = asList(await api("GET", "/api/config/fiscal-position-tax-maps"));
      const gone = !listHasId(after, created.id);
      record(
        "CRUD-ACC-fiscal-position-tax-maps",
        found && gone,
        found && gone ? `id=${created.id}` : `found=${found} gone=${gone}`
      );
    }
  } catch (e) {
    record("CRUD-ACC-fiscal-position-tax-maps", false, e.message);
  }

  // Exchange rates — create + list (no delete API)
  try {
    const currencies = asList(await api("GET", "/api/currencies"));
    const currency = currencies.find((c) => c.code !== "USD") || currencies[0];
    if (!currency) throw new Error("no currencies");
    const rateDate = `2099-01-${String((Date.now() % 27) + 1).padStart(2, "0")}`;
    const created = await api("POST", "/api/exchange-rates", {
      currency: { id: currency.id },
      rateDate,
      rate: 3.75,
    });
    const listed = asList(await api("GET", "/api/exchange-rates"));
    const ok = created?.id && listHasId(listed, created.id);
    record("CRUD-ACC-exchange-rates", ok, ok ? `id=${created.id} (C+R only)` : "missing from list");
  } catch (e) {
    record("CRUD-ACC-exchange-rates", false, e.message);
  }
}

async function runDocumentCrud() {
  console.log("\n=== Draft sales/purchase document CRUD ===");

  const partners = asList(await api("GET", "/api/partners"));
  const customer = partners.find((p) => p.customer) || partners[0];
  const vendor = partners.find((p) => p.vendor) || partners[0];
  const products = asList(await api("GET", "/api/products"));
  const product = products[0];

  if (!customer || !product) {
    record("CRUD-DOC-sale-orders", false, "missing customer/product seed");
    record("CRUD-DOC-customer-invoices", false, "skipped");
    record("CRUD-DOC-purchase-orders", false, "skipped");
    record("CRUD-DOC-vendor-bills", false, "skipped");
    return;
  }

  const saleLine = {
    productId: product.id,
    description: product.name,
    quantity: 1,
    unitPrice: Number(product.salePrice) || 50,
    taxId: product.taxId,
  };
  const buyLine = {
    ...saleLine,
    unitPrice: Number(product.costPrice) || 25,
  };

  // Sale order draft CRUD
  try {
    const soRef = uniq("so-ref");
    const created = await api("POST", "/api/sale-orders", {
      partnerId: customer.id,
      orderDate: today(),
      lines: [saleLine],
    });
    const one = await api("GET", `/api/sale-orders/${created.id}`);
    await api("PUT", `/api/sale-orders/${created.id}`, {
      partnerId: customer.id,
      orderDate: today(),
      customerReference: soRef,
      lines: [saleLine],
    });
    const afterPut = await api("GET", `/api/sale-orders/${created.id}`);
    await api("DELETE", `/api/sale-orders/${created.id}`);
    const gone = await rawFetch("GET", `/api/sale-orders/${created.id}`, undefined, adminToken);
    record(
      "CRUD-DOC-sale-orders",
      one?.id === created.id && afterPut?.customerReference === soRef && !gone.ok,
      `id=${created.id}`
    );
  } catch (e) {
    record("CRUD-DOC-sale-orders", false, e.message);
  }

  // Customer invoice direct draft CRUD
  try {
    const invNarration = uniq("inv");
    const invNarrationU = uniq("inv-U");
    const created = await api("POST", "/api/customer-invoices", {
      partnerId: customer.id,
      invoiceDate: today(),
      narration: invNarration,
      lines: [saleLine],
    });
    const one = await api("GET", `/api/customer-invoices/${created.id}`);
    await api("PUT", `/api/customer-invoices/${created.id}`, {
      partnerId: customer.id,
      invoiceDate: today(),
      narration: invNarrationU,
      lines: [saleLine],
    });
    const afterPut = await api("GET", `/api/customer-invoices/${created.id}`);
    await api("DELETE", `/api/customer-invoices/${created.id}`);
    const gone = await rawFetch("GET", `/api/customer-invoices/${created.id}`, undefined, adminToken);
    record(
      "CRUD-DOC-customer-invoices",
      one?.state === "DRAFT" && afterPut?.narration === invNarrationU && !gone.ok,
      `id=${created.id} state=${one?.state}`
    );
  } catch (e) {
    record("CRUD-DOC-customer-invoices", false, e.message);
  }

  // Purchase order draft CRUD
  try {
    if (!vendor) throw new Error("no vendor");
    const created = await api("POST", "/api/purchase-orders", {
      partnerId: vendor.id,
      orderDate: today(),
      lines: [buyLine],
    });
    const one = await api("GET", `/api/purchase-orders/${created.id}`);
    await api("PUT", `/api/purchase-orders/${created.id}`, {
      partnerId: vendor.id,
      orderDate: today(),
      lines: [{ ...buyLine, quantity: 2 }],
    });
    const afterPut = await api("GET", `/api/purchase-orders/${created.id}`);
    const qty =
      afterPut?.lines?.[0]?.quantity ?? afterPut?.lines?.[0]?.qty ?? null;
    await api("DELETE", `/api/purchase-orders/${created.id}`);
    const gone = await rawFetch("GET", `/api/purchase-orders/${created.id}`, undefined, adminToken);
    record(
      "CRUD-DOC-purchase-orders",
      one?.id === created.id && Number(qty) === 2 && !gone.ok,
      `id=${created.id} qty=${qty}`
    );
  } catch (e) {
    record("CRUD-DOC-purchase-orders", false, e.message);
  }

  // Vendor bill direct draft CRUD
  try {
    if (!vendor) throw new Error("no vendor");
    const billNarrationU = uniq("bill-U");
    const created = await api("POST", "/api/vendor-bills", {
      partnerId: vendor.id,
      billDate: today(),
      narration: uniq("bill"),
      lines: [buyLine],
    });
    const one = await api("GET", `/api/vendor-bills/${created.id}`);
    await api("PUT", `/api/vendor-bills/${created.id}`, {
      partnerId: vendor.id,
      billDate: today(),
      narration: billNarrationU,
      lines: [buyLine],
    });
    const afterPut = await api("GET", `/api/vendor-bills/${created.id}`);
    await api("DELETE", `/api/vendor-bills/${created.id}`);
    const gone = await rawFetch("GET", `/api/vendor-bills/${created.id}`, undefined, adminToken);
    record(
      "CRUD-DOC-vendor-bills",
      one?.state === "DRAFT" && afterPut?.narration === billNarrationU && !gone.ok,
      `id=${created.id}`
    );
  } catch (e) {
    record("CRUD-DOC-vendor-bills", false, e.message);
  }
}

async function main() {
  console.log(`CRUD acceptance tests → ${BASE}\n`);
  const start = Date.now();

  try {
    adminToken = await login(USER, PASS);
    await resetAll();
    await runConfigCrud();
    await runMasterdataCrud();
    await runAccountingCrud();
    await runDocumentCrud();
  } catch (e) {
    console.error("Fatal:", e.message);
    record("CRUD-FATAL", false, e.message);
  }

  const passed = results.filter((r) => r.ok).length;
  const failed = results.filter((r) => !r.ok);
  console.log("\n========================================");
  console.log(`CRUD SUMMARY: ${passed}/${results.length} passed`);
  if (failed.length) {
    console.log("Failed:");
    for (const f of failed) console.log(`  - ${f.name}: ${f.detail}`);
  }
  console.log(`Completed in ${((Date.now() - start) / 1000).toFixed(1)}s`);
  console.log("========================================\n");
  process.exit(failed.length ? 1 : 0);
}

main();
