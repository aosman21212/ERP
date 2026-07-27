"use client";

import Link from "next/link";
import { REPORT_NAV_ITEMS } from "@/lib/app-nav";
import { TranslatedPageHeader } from "@/components/TranslatedPageHeader";
import { useT } from "@/lib/i18n/useT";

const GROUPS: { title: string; hrefs: string[] }[] = [
  {
    title: "Statement",
    hrefs: [
      "/accounting/reports/balance-sheet",
      "/accounting/reports/profit-loss",
      "/accounting/reports/cash-flow",
      "/accounting/reports/executive-summary",
      "/accounting/reports/trial-balance",
      "/accounting/reports/tax-return",
    ],
  },
  {
    title: "Audit",
    hrefs: [
      "/accounting/reports/general-ledger",
      "/accounting/reports/journal-audit",
      "/accounting/reports/audit-trail",
    ],
  },
  {
    title: "Partner",
    hrefs: [
      "/accounting/reports/partner-ledger",
      "/accounting/reports/aged-receivable",
      "/accounting/reports/aged-payable",
      "/accounting/reports/invoice-analysis",
    ],
  },
  {
    title: "Management",
    hrefs: [
      "/accounting/reports/analytic",
      "/accounting/reports/deferred-revenue",
      "/accounting/reports/deferred-expense",
      "/accounting/reports/depreciation-schedule",
      "/accounting/reports/budget-vs-actual",
    ],
  },
];

const DESCRIPTIONS: Record<string, string> = {
  "/accounting/reports/balance-sheet": "Assets = Liabilities + Equity",
  "/accounting/reports/profit-loss": "Income minus expenses",
  "/accounting/reports/cash-flow": "Operating, investing, financing cash movements",
  "/accounting/reports/executive-summary": "Liquidity and profitability KPIs",
  "/accounting/reports/trial-balance": "Debit and credit totals per account",
  "/accounting/reports/general-ledger": "Journal items with running balance",
  "/accounting/reports/journal-audit": "Posted entries grouped by journal",
  "/accounting/reports/partner-ledger": "Journal items by partner",
  "/accounting/reports/aged-receivable": "Outstanding customer invoices by bucket",
  "/accounting/reports/aged-payable": "Outstanding vendor bills by bucket",
  "/accounting/reports/tax-return": "Tax receivable and payable balances",
  "/accounting/reports/analytic": "Analytic account amounts",
  "/accounting/reports/deferred-revenue": "Deferred revenue recognition schedules",
  "/accounting/reports/deferred-expense": "Deferred expense recognition schedules",
  "/accounting/reports/depreciation-schedule": "Fixed assets and book values",
  "/accounting/reports/budget-vs-actual": "Budget lines vs posted amounts",
  "/accounting/reports/invoice-analysis": "Invoice and bill aggregates by state",
  "/accounting/reports/audit-trail": "Recent audit events",
};

export default function ReportsHubPage() {
  const t = useT();
  const byHref = Object.fromEntries(REPORT_NAV_ITEMS.map((i) => [i.href, i]));

  return (
    <div>
      <nav className="mb-4 text-sm text-gray-500">
        <Link href="/accounting/dashboard" className="hover:text-brand">
          {t("pages.accountingDashboard.title")}
        </Link>
        <span className="mx-2">›</span>
        <span className="text-gray-800">{t("common.reports")}</span>
      </nav>
      <TranslatedPageHeader titleKey="pages.reportsHub.title" subtitleKey="pages.reportsHub.subtitle" />
      <div className="space-y-8">
        {GROUPS.map((group) => (
          <section key={group.title}>
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-gray-500">{group.title}</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {group.hrefs.map((href) => {
                const item = byHref[href];
                if (!item) return null;
                return (
                  <Link key={href} href={href} className="card p-5 transition hover:shadow-md">
                    <h3 className="font-semibold text-gray-900">{t(item.labelKey)}</h3>
                    <p className="mt-1 text-sm text-gray-500">{DESCRIPTIONS[href] ?? "Open report"}</p>
                  </Link>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
