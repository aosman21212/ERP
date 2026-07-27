#!/usr/bin/env node
/**
 * CFO acceptance tests — run: npm run test:cfo
 * Requires Docker (frontend :3000). Uses admin + optional sales user.
 */

const BASE = process.env.ERP_BASE_URL || "http://localhost:3000";
const USER = process.env.ERP_USER || "admin";
const PASS = process.env.ERP_PASS || "admin123";
const SALES_USER = process.env.ERP_SALES_USER || "sales";
const SALES_PASS = process.env.ERP_SALES_PASS || "sales123";

const results = [];
let adminToken = null;

function today() {
  return new Date().toISOString().slice(0, 10);
}

function record(id, ok, detail = "") {
  const name = id;
  results.push({ name, ok, detail });
  console.log(`  [${ok ? "PASS" : "FAIL"}] ${name}${detail ? ` — ${detail}` : ""}`);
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

function approxZero(n, t = 0.05) {
  return Math.abs(Number(n)) <= t;
}

async function resetAll() {
  await api("POST", "/api/admin/reset-data", { mode: "ALL", confirm: "DELETE" });
}

async function main() {
  console.log(`CFO acceptance tests → ${BASE}\n`);
  const start = Date.now();

  try {
    adminToken = await login(USER, PASS);
    await resetAll();

    // CFO-GL-01 unbalanced manual JE
    try {
      const journals = await api("GET", "/api/journals");
      const gen = journals.find((j) => j.type === "GENERAL") || journals[0];
      const accounts = await api("GET", "/api/accounts/raw");
      const a1 = accounts[0];
      const a2 = accounts[1] || accounts[0];
      await api("POST", "/api/journal-entries/manual", {
        journalId: gen.id,
        entryDate: today(),
        reference: "CFO unbalanced",
        lines: [
          { accountId: a1.id, debit: 100, credit: 0, label: "test" },
          { accountId: a2.id, debit: 0, credit: 50, label: "test" },
        ],
      });
      record("CFO-GL-01", false, "expected rejection");
    } catch (e) {
      record("CFO-GL-01", e.status === 400 || /balance/i.test(e.message), e.message);
    }

    // CFO-GL-02 balanced manual JE
    try {
      const journals = await api("GET", "/api/journals");
      const gen = journals.find((j) => j.type === "GENERAL") || journals[0];
      const accounts = await api("GET", "/api/accounts/raw");
      const a1 = accounts[0];
      const a2 = accounts[1] || accounts[0];
      const je = await api("POST", "/api/journal-entries/manual", {
        journalId: gen.id,
        entryDate: today(),
        reference: "CFO balanced",
        lines: [
          { accountId: a1.id, debit: 10, credit: 0, label: "test" },
          { accountId: a2.id, debit: 0, credit: 10, label: "test" },
        ],
      });
      record("CFO-GL-02", je.state === "POSTED", je.state);
    } catch (e) {
      record("CFO-GL-02", false, e.message);
    }

    // CFO-GL-03 lock date blocks posting on or before lock
    try {
      const settings = await api("GET", "/api/company-settings");
      await api("PUT", "/api/company-settings", { ...settings, lockDate: today() });
      const journals = await api("GET", "/api/journals");
      const gen = journals.find((j) => j.type === "GENERAL") || journals[0];
      const accounts = await api("GET", "/api/accounts/raw");
      try {
        await api("POST", "/api/journal-entries/manual", {
          journalId: gen.id,
          entryDate: today(),
          reference: "CFO lock date",
          lines: [
            { accountId: accounts[0].id, debit: 1, credit: 0, label: "x" },
            { accountId: accounts[1].id, debit: 0, credit: 1, label: "x" },
          ],
        });
        record("CFO-GL-03", false, "should block");
      } catch (e) {
        record("CFO-GL-03", /lock date/i.test(e.message), e.message);
      }
      await api("PUT", "/api/company-settings", { ...settings, lockDate: null });
    } catch (e) {
      record("CFO-GL-03", false, e.message);
    }

    // CFO-RPT-02 trial balance
    try {
      const tb = await api("GET", "/api/reports/trial-balance");
      record("CFO-RPT-02", approxZero(tb.total), `total=${tb.total}`);
    } catch (e) {
      record("CFO-RPT-02", false, e.message);
    }

    // CFO-GL-05 closed period blocks posting
    try {
      const year = new Date().getFullYear();
      await api("POST", `/api/accounting-periods/ensure-year/${year}`);
      const periods = await api("GET", "/api/accounting-periods");
      const current = periods.find((p) => p.dateFrom <= today() && p.dateTo >= today());
      if (!current) throw new Error("no current period");
      await api("POST", `/api/accounting-periods/${current.id}/close`);
      const journals = await api("GET", "/api/journals");
      const gen = journals.find((j) => j.type === "GENERAL") || journals[0];
      const accounts = await api("GET", "/api/accounts/raw");
      try {
        await api("POST", "/api/journal-entries/manual", {
          journalId: gen.id,
          entryDate: today(),
          reference: "CFO closed period",
          lines: [
            { accountId: accounts[0].id, debit: 1, credit: 0, label: "x" },
            { accountId: accounts[1].id, debit: 0, credit: 1, label: "x" },
          ],
        });
        record("CFO-GL-05", false, "should block");
      } catch (e) {
        record("CFO-GL-05", /closed|period/i.test(e.message), e.message);
      }
      await api("POST", `/api/accounting-periods/${current.id}/reopen`);
    } catch (e) {
      record("CFO-GL-05", false, e.message);
    }

    // CFO-AUD-01 audit after reopen
    try {
      const events = await api("GET", "/api/audit-events");
      record("CFO-AUD-01", Array.isArray(events) && events.length > 0, `count=${events?.length}`);
    } catch (e) {
      record("CFO-AUD-01", false, e.message);
    }

    // E2E AP/AR flow (reuse smoke pattern)
    const partners = await api("GET", "/api/partners");
    const customer = partners.find((p) => p.customer);
    const vendor = partners.find((p) => p.vendor);
    const products = await api("GET", "/api/products");
    const product = products[0];

    const line = {
      productId: product.id,
      description: product.name,
      quantity: 1,
      unitPrice: Number(product.salePrice) || 100,
      taxId: product.taxId,
    };

    let soId, invId, poId, billId;
    try {
      const so = await api("POST", "/api/sale-orders", {
        partnerId: customer.id,
        orderDate: today(),
        lines: [line],
      });
      soId = so.id;
      await api("POST", `/api/sale-orders/${soId}/confirm`);
      const inv = await api("POST", `/api/sale-orders/${soId}/invoice`);
      invId = inv.id;
      await api("POST", `/api/customer-invoices/${invId}/post`);
      await api("POST", `/api/customer-invoices/${invId}/pay`, {});
      record("CFO-AR-01", true, inv.name);
    } catch (e) {
      record("CFO-AR-01", false, e.message);
    }

    try {
      const po = await api("POST", "/api/purchase-orders", {
        partnerId: vendor.id,
        orderDate: today(),
        lines: [{ ...line, unitPrice: Number(product.costPrice) || 50 }],
      });
      poId = po.id;
      await api("POST", `/api/purchase-orders/${poId}/confirm`);
      const bill = await api("POST", `/api/purchase-orders/${poId}/bill`);
      billId = bill.id;
      await api("POST", `/api/vendor-bills/${billId}/post`);
      record("CFO-AP-01", true, bill.name);

      try {
        const cn = await api("POST", `/api/vendor-bills/${billId}/credit-note`);
        const postedCn = await api("POST", `/api/vendor-bills/${cn.id}/post`);
        record(
          "CFO-AP-03",
          postedCn.documentType === "CREDIT_NOTE" && postedCn.state === "POSTED",
          postedCn.name
        );
      } catch (e) {
        record("CFO-AP-03", false, e.message);
      }

      try {
        const po2 = await api("POST", "/api/purchase-orders", {
          partnerId: vendor.id,
          orderDate: today(),
          lines: [{ ...line, unitPrice: Number(product.costPrice) || 50 }],
        });
        await api("POST", `/api/purchase-orders/${po2.id}/confirm`);
        const bill2 = await api("POST", `/api/purchase-orders/${po2.id}/bill`);
        const postedBill2 = await api("POST", `/api/vendor-bills/${bill2.id}/post`);
        const payAmount = Number(postedBill2.amountTotal) || 50;
        const journals = await api("GET", "/api/journals");
        const bank = journals.find((j) => j.type === "BANK") || journals[0];
        const batch = await api("POST", "/api/batch-payments", {
          journal: { id: bank.id },
          paymentDate: today(),
          paymentType: "OUTBOUND",
          lines: [
            {
              partnerId: vendor.id,
              amount: payAmount,
              billId: postedBill2.id,
            },
          ],
        });
        const confirmed = await api("POST", `/api/batch-payments/${batch.id}/confirm`);
        record("CFO-AP-02", confirmed.state === "CONFIRMED", confirmed.name);
      } catch (e) {
        record("CFO-AP-02", false, e.message);
      }
    } catch (e) {
      record("CFO-AP-01", false, e.message);
    }

    try {
      const ap = await api("GET", "/api/reports/aged-payable");
      record("CFO-AP-04", Array.isArray(ap) || Array.isArray(ap?.lines), "ok");
    } catch (e) {
      record("CFO-AP-04", false, e.message);
    }

    try {
      const ar = await api("GET", "/api/reports/aged-receivable");
      record("CFO-AR-02", Array.isArray(ar) || Array.isArray(ar?.lines), "ok");
    } catch (e) {
      record("CFO-AR-02", false, e.message);
    }

    try {
      const bs = await api("GET", "/api/reports/balance-sheet");
      record("CFO-RPT-01", approxZero(bs.total), `total=${bs.total}`);
    } catch (e) {
      record("CFO-RPT-01", false, e.message);
    }

    try {
      const tax = await api("GET", "/api/reports/tax-return");
      record("CFO-TAX-01", Array.isArray(tax) || tax?.lines !== undefined, "ok");
    } catch (e) {
      record("CFO-TAX-01", false, e.message);
    }

    // CFO-AR-03 credit limit
    try {
      await api("PUT", `/api/partners/${customer.id}`, {
        ...customer,
        creditLimit: 1,
      });
      const bigLine = { ...line, unitPrice: 5000 };
      const so2 = await api("POST", "/api/sale-orders", {
        partnerId: customer.id,
        orderDate: today(),
        lines: [bigLine],
      });
      try {
        await api("POST", `/api/sale-orders/${so2.id}/confirm`);
        record("CFO-AR-03", false, "should block confirm");
      } catch (e) {
        record("CFO-AR-03", /credit limit/i.test(e.message), e.message);
      }
    } catch (e) {
      record("CFO-AR-03", false, e.message);
    }

    // CFO-CASH-01 bank import
    try {
      const journals = await api("GET", "/api/journals");
      const bank = journals.find((j) => j.type === "BANK") || journals[0];
      const csv = `${today()},Test line,50.00,REF1`;
      const stmt = await api("POST", "/api/bank-statements/import", {
        journalId: bank.id,
        name: "CFO import",
        statementDate: today(),
        balanceStart: 0,
        csv,
      });
      record("CFO-CASH-01", !!stmt.id, String(stmt.id));
    } catch (e) {
      record("CFO-CASH-01", false, e.message);
    }

    // CFO-CLOSE-01
    try {
      const journals = await api("GET", "/api/journals");
      const gen = journals.find((j) => j.type === "GENERAL");
      const closing = await api("POST", "/api/year-end-closings", {
        fiscalYearEnd: today(),
        journalId: gen?.id,
      });
      record("CFO-CLOSE-01", !!closing.id, String(closing.id));
    } catch (e) {
      record("CFO-CLOSE-01", false, e.message);
    }

    // CFO-BUD-01 budget vs actual
    try {
      const accounts = await api("GET", "/api/accounts/raw");
      const budget = await api("POST", "/api/budgets", {
        name: "CFO Budget",
        dateFrom: `${new Date().getFullYear()}-01-01`,
        dateTo: `${new Date().getFullYear()}-12-31`,
        lines: [{ accountId: accounts[0].id, plannedAmount: 1000 }],
      });
      await api("POST", `/api/budgets/${budget.id}/confirm`);
      const bva = await api("GET", `/api/reports/budget-vs-actual?budgetId=${budget.id}`);
      record("CFO-BUD-01", Array.isArray(bva) && bva.length >= 1, `lines=${bva?.length}`);
    } catch (e) {
      record("CFO-BUD-01", false, e.message);
    }

    // CFO-FA-01 asset depreciation posts JE
    try {
      const entriesBefore = await api("GET", "/api/journal-entries");
      const beforeCount = Array.isArray(entriesBefore) ? entriesBefore.length : 0;
      const asset = await api("POST", "/api/assets", {
        name: "CFO Test Asset",
        purchaseValue: 1200,
        acquisitionDate: today(),
      });
      await api("POST", `/api/assets/${asset.id}/confirm`);
      await api("POST", `/api/assets/${asset.id}/depreciate`);
      const entriesAfter = await api("GET", "/api/journal-entries");
      const afterCount = Array.isArray(entriesAfter) ? entriesAfter.length : 0;
      record("CFO-FA-01", afterCount > beforeCount, `entries ${beforeCount}→${afterCount}`);
    } catch (e) {
      record("CFO-FA-01", false, e.message);
    }

    // CFO-SEC-01 sales user cannot post manual JE
    try {
      const salesToken = await login(SALES_USER, SALES_PASS);
      const journals = await api("GET", "/api/journals", undefined, salesToken);
      const gen = journals.find((j) => j.type === "GENERAL") || journals[0];
      const accounts = await api("GET", "/api/accounts/raw", undefined, salesToken);
      const res = await rawFetch(
        "POST",
        "/api/journal-entries/manual",
        {
          journalId: gen.id,
          entryDate: today(),
          reference: "sales attempt",
          lines: [
            { accountId: accounts[0].id, debit: 1, credit: 0, label: "x" },
            { accountId: accounts[1].id, debit: 0, credit: 1, label: "x" },
          ],
        },
        salesToken
      );
      record("CFO-SEC-01", res.status === 403, `HTTP ${res.status}`);
    } catch (e) {
      record("CFO-SEC-01", false, e.message);
    }

    // --- SA / ZATCA localization (fresh reset) ---
    await resetAll();

    // CFO-LOC-01 list packages
    try {
      const packages = await api("GET", "/api/localization/packages");
      const codes = (packages || []).map((p) => p.code);
      record(
        "CFO-LOC-01",
        codes.includes("generic") && codes.includes("sa"),
        codes.join(",")
      );
    } catch (e) {
      record("CFO-LOC-01", false, e.message);
    }

    // CFO-LOC-02 apply SA package
    try {
      const applied = await api("POST", "/api/localization/apply", { code: "sa" });
      const taxes = await api("GET", "/api/taxes");
      const fps = await api("GET", "/api/config/fiscal-positions");
      const taxNames = (taxes || []).map((t) => t.name);
      const fpNames = (fps || []).map((f) => f.name);
      const ok =
        applied.fiscalLocalizationPackage === "sa" &&
        applied.currencyCode === "SAR" &&
        /saudi/i.test(applied.country || "") &&
        taxNames.includes("VAT 15%") &&
        fpNames.includes("Domestic") &&
        fpNames.some((n) => /export/i.test(n)) &&
        fpNames.includes("Exempt");
      record(
        "CFO-LOC-02",
        ok,
        `pkg=${applied.fiscalLocalizationPackage} cur=${applied.currencyCode}`
      );
    } catch (e) {
      record("CFO-LOC-02", false, e.message);
    }

    // Ensure company identity for ZATCA QR
    try {
      const settings = await api("GET", "/api/company-settings");
      await api("PUT", "/api/company-settings", {
        ...settings,
        companyName: settings.companyName || "YourCompany",
        vat: settings.vat || "300000000000003",
      });
    } catch (e) {
      console.log(`  [WARN] company VAT setup: ${e.message}`);
    }

    const locPartners = await api("GET", "/api/partners");
    const locCustomer = locPartners.find((p) => p.customer);
    const locProducts = await api("GET", "/api/products");
    const locProduct = locProducts[0];

    async function postCustomerInvoice(partnerId, opts = {}) {
      const so = await api("POST", "/api/sale-orders", {
        partnerId,
        orderDate: today(),
        fiscalPositionId: opts.fiscalPositionId,
        lines: [
          {
            productId: locProduct.id,
            description: locProduct.name,
            quantity: 1,
            unitPrice: Number(locProduct.salePrice) || 100,
            taxId: opts.taxId ?? locProduct.taxId,
          },
        ],
      });
      await api("POST", `/api/sale-orders/${so.id}/confirm`);
      const inv = await api("POST", `/api/sale-orders/${so.id}/invoice`);
      return api("POST", `/api/customer-invoices/${inv.id}/post`);
    }

    // CFO-LOC-04 SA pack → QR on posted invoice
    try {
      const posted = await postCustomerInvoice(locCustomer.id);
      const qrOk =
        typeof posted.zatcaQrBase64 === "string" &&
        posted.zatcaQrBase64.startsWith("data:image/png;base64,");
      record("CFO-LOC-04", qrOk, qrOk ? "QR attached" : "missing QR");
    } catch (e) {
      record("CFO-LOC-04", false, e.message);
    }

    // CFO-LOC-03 cannot re-apply after posted JE
    try {
      const res = await rawFetch("POST", "/api/localization/apply", { code: "sa" }, adminToken);
      record(
        "CFO-LOC-03",
        res.status === 400,
        res.status === 400 ? res.data?.message || "blocked" : `HTTP ${res.status}`
      );
    } catch (e) {
      record("CFO-LOC-03", false, e.message);
    }

    // CFO-LOC-07 Export FP remaps VAT 15% → zero tax
    try {
      const taxes = await api("GET", "/api/taxes");
      const fps = await api("GET", "/api/config/fiscal-positions");
      const vat15 = taxes.find((t) => t.name === "VAT 15%");
      const exportFp = fps.find((f) => /export/i.test(f.name));
      if (!vat15 || !exportFp) {
        record("CFO-LOC-07", false, "missing VAT15 or Export FP");
      } else {
        const posted = await postCustomerInvoice(locCustomer.id, {
          fiscalPositionId: exportFp.id,
          taxId: vat15.id,
        });
        record(
          "CFO-LOC-07",
          approxZero(posted.amountTax),
          `tax=${posted.amountTax} untaxed=${posted.amountUntaxed}`
        );
      }
    } catch (e) {
      record("CFO-LOC-07", false, e.message);
    }

    // Reset for generic / partner-ZATCA cases (no SA pack)
    await resetAll();
    {
      const settings = await api("GET", "/api/company-settings");
      await api("PUT", "/api/company-settings", {
        ...settings,
        companyName: settings.companyName || "YourCompany",
        vat: "300000000000003",
        fiscalLocalizationPackage: "generic",
      });
    }
    const genPartners = await api("GET", "/api/partners");
    const genCustomer = genPartners.find((p) => p.customer);
    const genProducts = await api("GET", "/api/products");
    const genProduct = genProducts[0];

    // CFO-LOC-06 neither SA nor partner ZATCA → no QR
    try {
      await api("PUT", `/api/partners/${genCustomer.id}`, {
        ...genCustomer,
        einvoiceFormat: null,
      });
      const so = await api("POST", "/api/sale-orders", {
        partnerId: genCustomer.id,
        orderDate: today(),
        lines: [
          {
            productId: genProduct.id,
            description: genProduct.name,
            quantity: 1,
            unitPrice: Number(genProduct.salePrice) || 100,
            taxId: genProduct.taxId,
          },
        ],
      });
      await api("POST", `/api/sale-orders/${so.id}/confirm`);
      const inv = await api("POST", `/api/sale-orders/${so.id}/invoice`);
      const posted = await api("POST", `/api/customer-invoices/${inv.id}/post`);
      const noQr = !posted.zatcaQrBase64;
      record("CFO-LOC-06", noQr, noQr ? "QR absent" : "unexpected QR");
    } catch (e) {
      record("CFO-LOC-06", false, e.message);
    }

    // CFO-LOC-05 generic pack + partner einvoiceFormat=ZATCA → QR
    try {
      const freshPartners = await api("GET", "/api/partners");
      const cust = freshPartners.find((p) => p.customer);
      await api("PUT", `/api/partners/${cust.id}`, {
        ...cust,
        einvoiceFormat: "ZATCA",
      });
      const so = await api("POST", "/api/sale-orders", {
        partnerId: cust.id,
        orderDate: today(),
        lines: [
          {
            productId: genProduct.id,
            description: genProduct.name,
            quantity: 1,
            unitPrice: Number(genProduct.salePrice) || 100,
            taxId: genProduct.taxId,
          },
        ],
      });
      await api("POST", `/api/sale-orders/${so.id}/confirm`);
      const inv = await api("POST", `/api/sale-orders/${so.id}/invoice`);
      const posted = await api("POST", `/api/customer-invoices/${inv.id}/post`);
      const qrOk =
        typeof posted.zatcaQrBase64 === "string" &&
        posted.zatcaQrBase64.startsWith("data:image/png;base64,");
      record("CFO-LOC-05", qrOk, qrOk ? "partner ZATCA QR" : "missing QR");
    } catch (e) {
      record("CFO-LOC-05", false, e.message);
    }
  } catch (e) {
    console.error("Fatal:", e.message);
  }

  const passed = results.filter((r) => r.ok).length;
  const failed = results.filter((r) => !r.ok);
  console.log("\n========================================");
  console.log(`CFO SUMMARY: ${passed}/${results.length} passed`);
  if (failed.length) {
    console.log("Failed:");
    for (const f of failed) console.log(`  - ${f.name}: ${f.detail}`);
  }
  console.log(`Completed in ${((Date.now() - start) / 1000).toFixed(1)}s`);
  console.log("========================================\n");
  process.exit(failed.length ? 1 : 0);
}

main();
