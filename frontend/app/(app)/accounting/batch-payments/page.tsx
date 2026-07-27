"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { money } from "@/lib/format";
import { Journal } from "@/lib/types";
import { EmptyState, Spinner } from "@/components/ui";
import { TranslatedPageHeader } from "@/components/TranslatedPageHeader";
import GroupedTable from "@/components/GroupedTable";
import { useSearchViewList } from "@/hooks/useSearchViewList";
import { batchPaymentsSearchView } from "@/lib/search-view-configs";

interface BatchPayment {
  id: number;
  name: string;
  paymentDate: string;
  paymentType: string;
  state: string;
  amountTotal: number;
}

export default function BatchPaymentsPage() {
  const qc = useQueryClient();
  const [journalId, setJournalId] = useState("");
  const [partnerId, setPartnerId] = useState("");
  const [amount, setAmount] = useState("100");

  const { data: journals } = useQuery({
    queryKey: ["journals"],
    queryFn: () => api<Journal[]>("/api/journals"),
  });
  const { filtered, grouped, searchBar, emptyMessage, isLoading, total } = useSearchViewList<BatchPayment>(
    batchPaymentsSearchView,
    ["batch-payments"],
    "/api/batch-payments"
  );

  const create = useMutation({
    mutationFn: () =>
      api<BatchPayment>("/api/batch-payments", {
        method: "POST",
        body: JSON.stringify({
          paymentDate: new Date().toISOString().slice(0, 10),
          paymentType: "OUTBOUND",
          journal: { id: Number(journalId) },
          lines: [{ partnerId: Number(partnerId), amount: Number(amount) }],
        }),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["batch-payments"] }),
  });

  const confirm = useMutation({
    mutationFn: (id: number) => api(`/api/batch-payments/${id}/confirm`, { method: "POST" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["batch-payments"] }),
  });

  return (
    <div>
      <TranslatedPageHeader titleKey="pages.batchPayments.title" subtitleKey="pages.batchPayments.subtitle" />
      <div className="card mb-6 grid grid-cols-3 gap-3 p-4">
        <select className="input" value={journalId} onChange={(e) => setJournalId(e.target.value)}>
          <option value="">Journal…</option>
          {(journals || []).map((j) => (
            <option key={j.id} value={j.id}>
              {j.code}
            </option>
          ))}
        </select>
        <input className="input" placeholder="Partner ID" value={partnerId} onChange={(e) => setPartnerId(e.target.value)} />
        <input className="input" placeholder="Amount" value={amount} onChange={(e) => setAmount(e.target.value)} />
        <button className="btn-primary col-span-3" onClick={() => create.mutate()} disabled={!journalId || !partnerId}>
          Create Draft Batch
        </button>
      </div>
      {searchBar}
      <div className="card overflow-hidden">
        {isLoading ? (
          <Spinner />
        ) : total === 0 && !emptyMessage ? (
          <EmptyState message="No batch payments yet." />
        ) : filtered.length === 0 ? (
          <EmptyState message={emptyMessage || "No records match your filters."} />
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-4 py-3">State</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <GroupedTable
              grouped={grouped}
              colSpan={6}
              renderRow={(b) => (
                <tr key={b.id}>
                  <td className="px-4 py-3">{b.name}</td>
                  <td className="px-4 py-3">{b.paymentDate}</td>
                  <td className="px-4 py-3">{b.paymentType}</td>
                  <td className="px-4 py-3 text-right">{money(b.amountTotal)}</td>
                  <td className="px-4 py-3">{b.state}</td>
                  <td className="px-4 py-3">
                    {b.state === "DRAFT" && (
                      <button className="text-brand hover:underline" onClick={() => confirm.mutate(b.id)}>
                        Confirm
                      </button>
                    )}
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
