"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Account, JournalEntryLine } from "@/lib/types";
import { money } from "@/lib/format";
import { EmptyState, ErrorBox, Spinner } from "@/components/ui";
import { TranslatedPageHeader } from "@/components/TranslatedPageHeader";
import { useSearchViewList } from "@/hooks/useSearchViewList";
import { reconcileSearchView } from "@/lib/search-view-configs";

export default function ReconcilePage() {
  const qc = useQueryClient();
  const [accountId, setAccountId] = useState<number | "">("");
  const [debitId, setDebitId] = useState<number | "">("");
  const [creditId, setCreditId] = useState<number | "">("");
  const [error, setError] = useState<string | null>(null);

  const { data: accounts } = useQuery({ queryKey: ["accounts"], queryFn: () => api<Account[]>("/api/accounts") });
  const { filtered, searchBar, emptyMessage, isLoading, total } = useSearchViewList<JournalEntryLine>(
    reconcileSearchView,
    ["open-items", accountId != null ? String(accountId) : "all"],
    "/api/reconcile/open-items",
    accountId ? { accountId: String(accountId) } : {}
  );

  const reconcile = useMutation({
    mutationFn: () => api("/api/reconcile", { method: "POST", body: JSON.stringify({ debitLineId: debitId, creditLineId: creditId }) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["open-items"] });
      qc.invalidateQueries({ queryKey: ["journal-items"] });
      setDebitId(""); setCreditId(""); setError(null);
    },
    onError: (e: any) => setError(e.message),
  });

  const debits = filtered.filter((l) => Number(l.debit) > 0);
  const credits = filtered.filter((l) => Number(l.credit) > 0);

  return (
    <div>
      <TranslatedPageHeader titleKey="pages.reconcile.title" subtitleKey="pages.reconcile.subtitle" />
      {searchBar}
      {error && <div className="mb-4"><ErrorBox message={error} /></div>}
      <div className="mb-4">
        <label className="label">Filter by account</label>
        <select className="input max-w-xs" value={accountId} onChange={(e) => setAccountId(e.target.value ? Number(e.target.value) : "")}>
          <option value="">All reconcileable</option>
          {accounts?.filter((a) => a.code === "121000" || a.code === "211000" || a.type === "Receivable" || a.type === "Payable").map((a) => (
            <option key={a.id} value={a.id}>{a.code} {a.name}</option>
          ))}
        </select>
      </div>
      {isLoading ? <Spinner /> : total === 0 && !emptyMessage ? (
        <EmptyState message="No open items to reconcile." />
      ) : filtered.length === 0 ? (
        <EmptyState message={emptyMessage || "No records match your filters."} />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="card overflow-hidden">
            <div className="border-b px-4 py-3 font-medium">Debit items (open)</div>
            {!debits.length ? <EmptyState message="No open debit items." /> : (
              <table className="w-full text-sm">
                <tbody>{debits.map((l) => (
                  <tr key={l.id} className={`cursor-pointer border-t hover:bg-gray-50 ${debitId === l.id ? "bg-blue-50" : ""}`}
                    onClick={() => setDebitId(l.id!)}>
                    <td className="px-4 py-2">{l.entryNumber} · {l.partnerName || l.label}</td>
                    <td className="px-4 py-2 text-right">{money(l.amountResidual ?? l.debit)}</td>
                  </tr>
                ))}</tbody>
              </table>
            )}
          </div>
          <div className="card overflow-hidden">
            <div className="border-b px-4 py-3 font-medium">Credit items (open)</div>
            {!credits.length ? <EmptyState message="No open credit items." /> : (
              <table className="w-full text-sm">
                <tbody>{credits.map((l) => (
                  <tr key={l.id} className={`cursor-pointer border-t hover:bg-gray-50 ${creditId === l.id ? "bg-blue-50" : ""}`}
                    onClick={() => setCreditId(l.id!)}>
                    <td className="px-4 py-2">{l.entryNumber} · {l.partnerName || l.label}</td>
                    <td className="px-4 py-2 text-right">{money(l.amountResidual ?? l.credit)}</td>
                  </tr>
                ))}</tbody>
              </table>
            )}
          </div>
        </div>
      )}
      <div className="mt-4 flex justify-end">
        <button className="btn-primary" disabled={!debitId || !creditId || reconcile.isPending}
          onClick={() => reconcile.mutate()}>
          {reconcile.isPending ? "Reconciling..." : "Reconcile selected"}
        </button>
      </div>
    </div>
  );
}
