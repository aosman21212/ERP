"use client";

import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Account, JournalEntryLine } from "@/lib/types";
import { money } from "@/lib/format";
import { EmptyState, PageHeader, Spinner, StateBadge } from "@/components/ui";
import GroupedTable from "@/components/GroupedTable";
import { useSearchViewList } from "@/hooks/useSearchViewList";
import { journalItemsSearchView } from "@/lib/search-view-configs";
import { useT } from "@/lib/i18n/useT";

export default function JournalItemsPage() {
  const t = useT();
  const searchParams = useSearchParams();
  const accountIdParam = searchParams.get("accountId");
  const accountId = accountIdParam ? Number(accountIdParam) : undefined;

  const { data: accounts } = useQuery({
    queryKey: ["accounts"],
    queryFn: () => api<Account[]>("/api/accounts"),
  });

  const selectedAccount = accountId
    ? (accounts || []).find((a) => a.id === accountId)
    : undefined;

  const { filtered, grouped, searchBar, emptyMessage, isLoading, total } = useSearchViewList<JournalEntryLine>(
    journalItemsSearchView,
    ["journal-items", accountId != null ? String(accountId) : "all"],
    "/api/journal-items",
    accountId ? { accountId: String(accountId) } : {}
  );

  return (
    <div>
      <PageHeader
        title={t("pages.journalItems.title")}
        subtitle={
          selectedAccount
            ? `${selectedAccount.code} — ${selectedAccount.name}`
            : t("pages.journalItems.subtitle")
        }
      />
      {searchBar}
      <div className="card overflow-hidden">
        {isLoading ? (
          <Spinner />
        ) : total === 0 && !emptyMessage ? (
          <EmptyState message="No journal items yet." />
        ) : filtered.length === 0 ? (
          <EmptyState message={emptyMessage || "No records match your filters."} />
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Entry</th>
                <th className="px-4 py-3">Account</th>
                <th className="px-4 py-3">Partner</th>
                <th className="px-4 py-3">Label</th>
                <th className="px-4 py-3 text-right">Debit</th>
                <th className="px-4 py-3 text-right">Credit</th>
                <th className="px-4 py-3 text-right">Residual</th>
                <th className="px-4 py-3">Reconciled</th>
              </tr>
            </thead>
            <GroupedTable
              grouped={grouped}
              colSpan={9}
              renderRow={(l) => (
                <tr key={l.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 text-gray-600">{l.entryDate}</td>
                  <td className="px-4 py-3 font-medium text-brand">{l.entryNumber}</td>
                  <td className="px-4 py-3">
                    {l.accountCode} {l.accountName}
                  </td>
                  <td className="px-4 py-3 text-gray-600">{l.partnerName || "-"}</td>
                  <td className="px-4 py-3 text-gray-600">{l.label}</td>
                  <td className="px-4 py-3 text-right">
                    {Number(l.debit) ? money(l.debit) : ""}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {Number(l.credit) ? money(l.credit) : ""}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {Number(l.amountResidual) ? money(l.amountResidual) : ""}
                  </td>
                  <td className="px-4 py-3">
                    {l.reconciled ? <StateBadge state="PAID" /> : <StateBadge state="DRAFT" />}
                  </td>
                </tr>
              )}
            />
          </table>
        )}
      </div>
    </div>
  );
}
