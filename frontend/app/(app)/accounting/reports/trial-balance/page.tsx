"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { money } from "@/lib/format";
import { Spinner } from "@/components/ui";
import { TranslatedPageHeader } from "@/components/TranslatedPageHeader";
import { ReportBreadcrumb } from "@/components/ReportBreadcrumb";
import { ExportButtons } from "@/components/ExportButtons";

interface FinancialReport {
  title: string;
  sections: { name: string; lines: { code: string; name: string; debit: number; credit: number; balance: number }[]; subtotal: number }[];
  total: number;
}

export default function TrialBalancePage() {
  const { data, isLoading } = useQuery({
    queryKey: ["trial-balance"],
    queryFn: () => api<FinancialReport>("/api/reports/trial-balance"),
  });

  return (
    <div>
      <ReportBreadcrumb current="Trial Balance" />
      <TranslatedPageHeader titleKey="pages.trialBalance.title" subtitleKey="pages.trialBalance.subtitle" />
      <ExportButtons exportPath="/api/reports/trial-balance" filenameBase="trial-balance" />
      {isLoading ? (
        <Spinner />
      ) : data ? (
        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Account</th>
                <th className="px-4 py-3 text-right">Debit</th>
                <th className="px-4 py-3 text-right">Credit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {(data.sections[0]?.lines || []).map((l) => (
                <tr key={l.code}>
                  <td className="px-4 py-3 font-mono">{l.code}</td>
                  <td className="px-4 py-3">{l.name}</td>
                  <td className="px-4 py-3 text-right">{Number(l.debit) ? money(l.debit) : ""}</td>
                  <td className="px-4 py-3 text-right">{Number(l.credit) ? money(l.credit) : ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="border-t bg-gray-50 px-4 py-3 text-right text-sm">
            Difference: <strong>{money(data.total)}</strong>
          </div>
        </div>
      ) : null}
    </div>
  );
}
