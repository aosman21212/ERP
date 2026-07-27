"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { money } from "@/lib/format";
import { Journal } from "@/lib/types";
import { EmptyState, Spinner } from "@/components/ui";
import { TranslatedPageHeader } from "@/components/TranslatedPageHeader";
import { useSearchViewList } from "@/hooks/useSearchViewList";
import { bankStatementsSearchView } from "@/lib/search-view-configs";

interface BankStatement {
  id: number;
  name: string;
  statementDate: string;
  balanceStart: number;
  balanceEnd?: number;
  state: string;
  journalName?: string;
  reference?: string;
  lines?: BankStatementLine[];
}

interface BankStatementLine {
  id: number;
  lineDate: string;
  label: string;
  amount: number;
  reconciled: boolean;
}

export default function BankReconciliationPage() {
  const qc = useQueryClient();
  const [csv, setCsv] = useState("2026-01-15,Payment ACME,1500.00,REF001");
  const [journalId, setJournalId] = useState("");

  const { data: journals } = useQuery({
    queryKey: ["journals"],
    queryFn: () => api<Journal[]>("/api/journals"),
  });
  const { filtered, searchBar, emptyMessage, isLoading, total } = useSearchViewList<BankStatement>(
    bankStatementsSearchView,
    ["bank-statements"],
    "/api/bank-statements"
  );

  const importCsv = useMutation({
    mutationFn: () =>
      api<BankStatement>("/api/bank-statements/import", {
        method: "POST",
        body: JSON.stringify({
          journalId: Number(journalId),
          name: "Imported " + new Date().toISOString().slice(0, 10),
          statementDate: new Date().toISOString().slice(0, 10),
          balanceStart: 0,
          csv,
        }),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["bank-statements"] }),
  });

  return (
    <div>
      <TranslatedPageHeader titleKey="pages.bankReconciliation.title" subtitleKey="pages.bankReconciliation.subtitle" />
      <div className="card mb-6 space-y-3 p-4">
        <h3 className="font-semibold">Import CSV</h3>
        <p className="text-sm text-gray-600">Format: date,label,amount,reference (one line per row)</p>
        <select className="input" value={journalId} onChange={(e) => setJournalId(e.target.value)}>
          <option value="">Select bank journal…</option>
          {(journals || []).filter((j) => j.type === "BANK" || j.type === "CASH").map((j) => (
            <option key={j.id} value={j.id}>
              {j.code} — {j.name}
            </option>
          ))}
        </select>
        <textarea className="input font-mono text-xs" rows={4} value={csv} onChange={(e) => setCsv(e.target.value)} />
        <button className="btn-primary" disabled={!journalId || importCsv.isPending} onClick={() => importCsv.mutate()}>
          Import Statement
        </button>
      </div>
      {searchBar}
      {isLoading ? (
        <Spinner />
      ) : total === 0 && !emptyMessage ? (
        <EmptyState message="No bank statements yet." />
      ) : filtered.length === 0 ? (
        <EmptyState message={emptyMessage || "No records match your filters."} />
      ) : (
        filtered.map((s) => (
          <div key={s.id} className="card mb-4 overflow-hidden">
            <div className="border-b bg-gray-50 px-4 py-3 font-semibold">
              {s.name} — {s.statementDate} ({s.state})
            </div>
            <table className="w-full text-sm">
              <thead className="text-left text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-4 py-2">Date</th>
                  <th className="px-4 py-2">Label</th>
                  <th className="px-4 py-2 text-right">Amount</th>
                  <th className="px-4 py-2">Reconciled</th>
                </tr>
              </thead>
              <tbody>
                {(s.lines || []).map((l) => (
                  <tr key={l.id} className="border-t">
                    <td className="px-4 py-2">{l.lineDate}</td>
                    <td className="px-4 py-2">{l.label}</td>
                    <td className="px-4 py-2 text-right">{money(l.amount)}</td>
                    <td className="px-4 py-2">{l.reconciled ? "Yes" : "No"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))
      )}
    </div>
  );
}
