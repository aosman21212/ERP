"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { money } from "@/lib/format";
import { Account } from "@/lib/types";
import { Spinner } from "@/components/ui";
import { TranslatedPageHeader } from "@/components/TranslatedPageHeader";
import { ReportBreadcrumb } from "@/components/ReportBreadcrumb";
import { ExportButtons } from "@/components/ExportButtons";

interface GlLine {
  entryDate: string;
  entryNumber: string;
  accountCode: string;
  accountName: string;
  partnerName?: string;
  label: string;
  debit: number;
  credit: number;
  balance: number;
}

export default function GeneralLedgerPage() {
  const [accountId, setAccountId] = useState("");
  const { data: accounts } = useQuery({
    queryKey: ["accounts"],
    queryFn: () => api<Account[]>("/api/accounts"),
  });
  const { data, isLoading } = useQuery({
    queryKey: ["general-ledger", accountId],
    queryFn: () =>
      api<GlLine[]>(`/api/reports/general-ledger${accountId ? `?accountId=${accountId}` : ""}`),
  });

  return (
    <div>
      <ReportBreadcrumb current="General Ledger" />
      <TranslatedPageHeader titleKey="pages.generalLedger.title" subtitleKey="pages.generalLedger.subtitle" />
      <ExportButtons
        exportPath="/api/reports/general-ledger"
        filenameBase="general-ledger"
        query={{ accountId: accountId || undefined }}
      />
      <div className="mb-4 w-64">
        <label className="label">Account filter</label>
        <select className="input" value={accountId} onChange={(e) => setAccountId(e.target.value)}>
          <option value="">All accounts</option>
          {(accounts || []).map((a) => (
            <option key={a.id} value={a.id}>
              {a.code} — {a.name}
            </option>
          ))}
        </select>
      </div>
      <div className="card overflow-hidden">
        {isLoading ? (
          <Spinner />
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Entry</th>
                <th className="px-4 py-3">Account</th>
                <th className="px-4 py-3">Label</th>
                <th className="px-4 py-3 text-right">Debit</th>
                <th className="px-4 py-3 text-right">Credit</th>
                <th className="px-4 py-3 text-right">Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {(data || []).map((l, i) => (
                <tr key={i}>
                  <td className="px-4 py-3">{l.entryDate}</td>
                  <td className="px-4 py-3">{l.entryNumber}</td>
                  <td className="px-4 py-3">
                    {l.accountCode} {l.accountName}
                  </td>
                  <td className="px-4 py-3">{l.label}</td>
                  <td className="px-4 py-3 text-right">{Number(l.debit) ? money(l.debit) : ""}</td>
                  <td className="px-4 py-3 text-right">{Number(l.credit) ? money(l.credit) : ""}</td>
                  <td className="px-4 py-3 text-right">{money(l.balance)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
