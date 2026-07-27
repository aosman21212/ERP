"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { ACCOUNTING_HUB_GROUPS } from "@/lib/app-nav";
import { money } from "@/lib/format";
import { PageHeader, Spinner } from "@/components/ui";
import { AccountingOnboardingBanner } from "@/components/OnboardingBanner";
import { CustomerInvoice, JournalEntry, VendorBill } from "@/lib/types";
import { useT } from "@/lib/i18n/useT";

export default function AccountingDashboardPage() {
  const t = useT();
  const invoices = useQuery({
    queryKey: ["customer-invoices", "INVOICE"],
    queryFn: () => api<CustomerInvoice[]>("/api/customer-invoices?documentType=INVOICE"),
  });
  const bills = useQuery({
    queryKey: ["vendor-bills", "BILL"],
    queryFn: () => api<VendorBill[]>("/api/vendor-bills?documentType=BILL"),
  });
  const entries = useQuery({
    queryKey: ["journal-entries"],
    queryFn: () => api<JournalEntry[]>("/api/journal-entries"),
  });

  if (invoices.isLoading || bills.isLoading) return <Spinner />;

  const unpaidInvoices = (invoices.data || []).filter((i) => i.state === "POSTED");
  const unpaidBills = (bills.data || []).filter((b) => b.state === "POSTED");
  const receivable = unpaidInvoices.reduce((s, i) => s + Number(i.amountTotal), 0);
  const payable = unpaidBills.reduce((s, b) => s + Number(b.amountTotal), 0);
  const recent = (entries.data || []).slice(0, 8);

  const cards = [
    {
      labelKey: "pages.accountingDashboard.cards.invoicesToCollect",
      value: money(receivable),
      count: t("pages.accountingDashboard.cards.openCount", { count: unpaidInvoices.length }),
      href: "/sales/invoices",
      color: "text-emerald-700",
    },
    {
      labelKey: "pages.accountingDashboard.cards.billsToPay",
      value: money(payable),
      count: t("pages.accountingDashboard.cards.openCount", { count: unpaidBills.length }),
      href: "/purchase/bills",
      color: "text-amber-700",
    },
    {
      labelKey: "pages.accountingDashboard.cards.journalEntries",
      value: String(entries.data?.length ?? 0),
      count: t("pages.accountingDashboard.cards.allTime"),
      href: "/accounting",
      color: "text-violet-700",
    },
    {
      labelKey: "pages.accountingDashboard.cards.allReports",
      value: t("pages.accountingDashboard.cards.reportsValue"),
      count: t("pages.accountingDashboard.cards.financialStatements"),
      href: "/accounting/reports",
      color: "text-sky-700",
    },
  ];

  return (
    <div>
      <PageHeader
        title={t("pages.accountingDashboard.title")}
        subtitle={t("pages.accountingDashboard.subtitle")}
      />

      <AccountingOnboardingBanner />

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
          <Link key={c.labelKey} href={c.href} className="card p-5 transition hover:shadow-md">
            <div className="text-sm text-gray-500">{t(c.labelKey)}</div>
            <div className={`mt-2 text-2xl font-semibold ${c.color}`}>{c.value}</div>
            <div className="mt-1 text-xs text-gray-400">{c.count}</div>
          </Link>
        ))}
      </div>

      <div className="mb-6 grid gap-4 lg:grid-cols-2 xl:grid-cols-4">
        {ACCOUNTING_HUB_GROUPS.map((group) => (
          <div key={group.titleKey} className="card p-5">
            <h3 className="mb-3 font-semibold text-gray-900">{t(group.titleKey)}</h3>
            <ul className="space-y-1">
              {group.items.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="block rounded-md px-2 py-1.5 text-sm text-brand hover:bg-gray-50"
                  >
                    {t(item.labelKey)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="card p-5">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-semibold text-gray-900">{t("pages.accountingDashboard.recentJournalEntries")}</h3>
          <Link href="/accounting" className="text-sm text-brand hover:underline">
            {t("pages.accountingDashboard.viewAll")}
          </Link>
        </div>
        {!recent.length ? (
          <p className="text-sm text-gray-500">{t("pages.accountingDashboard.noJournalEntries")}</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase text-gray-500">
              <tr>
                <th className="pb-2">Number</th>
                <th className="pb-2">Date</th>
                <th className="pb-2">Journal</th>
                <th className="pb-2">Reference</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {recent.map((e) => (
                <tr key={e.id}>
                  <td className="py-2 font-medium text-brand">{e.entryNumber}</td>
                  <td className="py-2 text-gray-600">{e.entryDate}</td>
                  <td className="py-2">{e.journalName}</td>
                  <td className="py-2 text-gray-600">{e.reference || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
