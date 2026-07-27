"use client";

import Link from "next/link";
import { PageHeader } from "@/components/ui";
import { useT } from "@/lib/i18n/useT";

const ENTRIES = [
  {
    title: "Customer Invoice",
    lines: [
      { account: "121000 Account Receivable", dr: "Total", cr: "" },
      { account: "400000 Product Sales", dr: "", cr: "Untaxed" },
      { account: "252000 Tax Payable", dr: "", cr: "Tax" },
    ],
  },
  {
    title: "Customer Payment",
    lines: [
      { account: "101401 Bank (or 101405 Cash)", dr: "Amount", cr: "" },
      { account: "121000 Account Receivable", dr: "", cr: "Amount" },
    ],
  },
  {
    title: "Customer Credit Note",
    lines: [
      { account: "400000 Product Sales", dr: "Untaxed", cr: "" },
      { account: "252000 Tax Payable", dr: "Tax", cr: "" },
      { account: "121000 Account Receivable", dr: "", cr: "Total" },
    ],
  },
  {
    title: "Vendor Bill",
    lines: [
      { account: "600000 Expenses", dr: "Untaxed", cr: "" },
      { account: "132000 Tax Receivable", dr: "Tax", cr: "" },
      { account: "211000 Account Payable", dr: "", cr: "Total" },
    ],
  },
  {
    title: "Vendor Payment",
    lines: [
      { account: "211000 Account Payable", dr: "Amount", cr: "" },
      { account: "101401 Bank (or 101405 Cash)", dr: "", cr: "Amount" },
    ],
  },
  {
    title: "Vendor Credit Note",
    lines: [
      { account: "211000 Account Payable", dr: "Total", cr: "" },
      { account: "600000 Expenses", dr: "", cr: "Untaxed" },
      { account: "132000 Tax Receivable", dr: "", cr: "Tax" },
    ],
  },
];

export default function CheatSheetPage() {
  const t = useT();
  return (
    <div>
      <PageHeader
        title={t("pages.cheatSheet.title")}
        subtitle={t("pages.cheatSheet.subtitle")}
        action={
          <a
            href="https://www.odoo.com/documentation/19.0/applications/finance/accounting/get_started/cheat_sheet.html"
            target="_blank"
            rel="noreferrer"
            className="btn-secondary"
          >
            Odoo docs ↗
          </a>
        }
      />

      <div className="mb-6 grid gap-4 lg:grid-cols-3">
        <div className="card p-5">
          <div className="text-sm font-semibold text-violet-900">Balance Sheet</div>
          <p className="mt-2 text-sm text-gray-600">
            Assets = Liabilities + Equity. Snapshot at a point in time.
          </p>
          <Link href="/accounting/reports/balance-sheet" className="mt-3 inline-block text-sm text-brand hover:underline">
            Open Balance Sheet →
          </Link>
        </div>
        <div className="card p-5">
          <div className="text-sm font-semibold text-emerald-900">Profit &amp; Loss</div>
          <p className="mt-2 text-sm text-gray-600">
            Income − Expenses = Net profit. Performance over a period.
          </p>
          <Link href="/accounting/reports/profit-loss" className="mt-3 inline-block text-sm text-brand hover:underline">
            Open P&amp;L →
          </Link>
        </div>
        <div className="card p-5">
          <div className="text-sm font-semibold text-sky-900">Reconciliation</div>
          <p className="mt-2 text-sm text-gray-600">
            Match payments to invoices on AR (121000) and AP (211000).
          </p>
          <Link href="/accounting/reconcile" className="mt-3 inline-block text-sm text-brand hover:underline">
            Reconcile →
          </Link>
        </div>
      </div>

      <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
        <strong>Balance = Debit − Credit.</strong> Every journal entry must balance: total debits = total credits.
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {ENTRIES.map((entry) => (
          <div key={entry.title} className="card overflow-hidden">
            <div className="border-b bg-gray-50 px-4 py-3 font-semibold">{entry.title}</div>
            <table className="w-full text-sm">
              <thead className="text-left text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-4 py-2">Account</th>
                  <th className="px-4 py-2 text-right">Debit</th>
                  <th className="px-4 py-2 text-right">Credit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {entry.lines.map((l, i) => (
                  <tr key={i}>
                    <td className="px-4 py-2 font-mono text-xs">{l.account}</td>
                    <td className="px-4 py-2 text-right text-emerald-700">{l.dr || "—"}</td>
                    <td className="px-4 py-2 text-right text-red-600">{l.cr || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      </div>

      <div className="mt-6 card p-5 text-sm text-gray-600">
        <p className="font-semibold text-gray-900">Account categories (Chart of Accounts)</p>
        <ul className="mt-2 list-inside list-disc space-y-1">
          <li>
            <strong>Assets:</strong> Bank and Cash, Receivable, Current/Fixed Assets
          </li>
          <li>
            <strong>Liabilities:</strong> Payable, Credit Card, Current Liabilities
          </li>
          <li>
            <strong>Equity:</strong> Capital (301000), Current Year Earnings
          </li>
          <li>
            <strong>P&amp;L:</strong> Income (400000), Expenses (600000), COGS (500000)
          </li>
        </ul>
      </div>
    </div>
  );
}
