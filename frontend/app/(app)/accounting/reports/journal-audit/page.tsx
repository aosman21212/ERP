"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { money } from "@/lib/format";
import { Spinner } from "@/components/ui";
import { TranslatedPageHeader } from "@/components/TranslatedPageHeader";
import { ReportBreadcrumb } from "@/components/ReportBreadcrumb";
import { ExportButtons } from "@/components/ExportButtons";
import { useT } from "@/lib/i18n/useT";

interface Line {
  journalCode: string;
  journalName: string;
  date: string;
  entryNumber: string;
  accountCode: string;
  accountName: string;
  partnerName?: string;
  label: string;
  debit: number;
  credit: number;
}

export default function JournalAuditPage() {
  const t = useT();
  const { data, isLoading } = useQuery({
    queryKey: ["journal-audit"],
    queryFn: () => api<Line[]>("/api/reports/journal-audit"),
  });

  return (
    <div>
      <ReportBreadcrumb current={t("pages.journalAudit.title")} />
      <TranslatedPageHeader titleKey="pages.journalAudit.title" subtitleKey="pages.journalAudit.subtitle" />
      <ExportButtons exportPath="/api/reports/journal-audit" filenameBase="journal-audit" />
      <div className="card overflow-hidden">
        {isLoading ? (
          <Spinner />
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
              <tr>
                <th className="px-4 py-3">Journal</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Entry</th>
                <th className="px-4 py-3">Account</th>
                <th className="px-4 py-3 text-right">Debit</th>
                <th className="px-4 py-3 text-right">Credit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {(data || []).map((l, i) => (
                <tr key={i}>
                  <td className="px-4 py-3">
                    {l.journalCode} {l.journalName}
                  </td>
                  <td className="px-4 py-3">{l.date}</td>
                  <td className="px-4 py-3">{l.entryNumber}</td>
                  <td className="px-4 py-3">
                    {l.accountCode} {l.accountName}
                  </td>
                  <td className="px-4 py-3 text-right">{Number(l.debit) ? money(l.debit) : ""}</td>
                  <td className="px-4 py-3 text-right">{Number(l.credit) ? money(l.credit) : ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
