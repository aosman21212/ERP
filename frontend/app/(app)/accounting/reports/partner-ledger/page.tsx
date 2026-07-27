"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { money } from "@/lib/format";
import { Partner } from "@/lib/types";
import { Spinner } from "@/components/ui";
import { TranslatedPageHeader } from "@/components/TranslatedPageHeader";
import { ReportBreadcrumb } from "@/components/ReportBreadcrumb";
import { ExportButtons } from "@/components/ExportButtons";
import { useT } from "@/lib/i18n/useT";

interface Line {
  partnerName: string;
  date: string;
  entryNumber: string;
  accountCode: string;
  accountName: string;
  label: string;
  debit: number;
  credit: number;
  balance: number;
}

export default function PartnerLedgerPage() {
  const t = useT();
  const [partnerId, setPartnerId] = useState("");
  const { data: partners } = useQuery({
    queryKey: ["partners"],
    queryFn: () => api<Partner[]>("/api/partners"),
  });
  const { data, isLoading } = useQuery({
    queryKey: ["partner-ledger", partnerId],
    queryFn: () =>
      api<Line[]>(`/api/reports/partner-ledger${partnerId ? `?partnerId=${partnerId}` : ""}`),
  });

  return (
    <div>
      <ReportBreadcrumb current={t("pages.partnerLedger.title")} />
      <TranslatedPageHeader titleKey="pages.partnerLedger.title" subtitleKey="pages.partnerLedger.subtitle" />
      <ExportButtons
        exportPath="/api/reports/partner-ledger"
        filenameBase="partner-ledger"
        query={{ partnerId: partnerId || undefined }}
      />
      <div className="mb-4 w-72">
        <label className="label">Partner filter</label>
        <select className="input" value={partnerId} onChange={(e) => setPartnerId(e.target.value)}>
          <option value="">All partners</option>
          {(partners || []).map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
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
                <th className="px-4 py-3">Partner</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Entry</th>
                <th className="px-4 py-3">Account</th>
                <th className="px-4 py-3 text-right">Debit</th>
                <th className="px-4 py-3 text-right">Credit</th>
                <th className="px-4 py-3 text-right">Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {(data || []).map((l, i) => (
                <tr key={i}>
                  <td className="px-4 py-3">{l.partnerName}</td>
                  <td className="px-4 py-3">{l.date}</td>
                  <td className="px-4 py-3">{l.entryNumber}</td>
                  <td className="px-4 py-3">
                    {l.accountCode} {l.accountName}
                  </td>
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
