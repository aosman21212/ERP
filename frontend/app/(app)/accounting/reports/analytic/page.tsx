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
  analyticCode: string;
  analyticName: string;
  amount: number;
  journalEntryLineId: number;
}

export default function AnalyticReportPage() {
  const t = useT();
  const { data, isLoading } = useQuery({
    queryKey: ["analytic-report"],
    queryFn: () => api<Line[]>("/api/reports/analytic"),
  });

  return (
    <div>
      <ReportBreadcrumb current={t("pages.analyticReport.title")} />
      <TranslatedPageHeader titleKey="pages.analyticReport.title" subtitleKey="pages.analyticReport.subtitle" />
      <ExportButtons exportPath="/api/reports/analytic" filenameBase="analytic" />
      <div className="card overflow-hidden">
        {isLoading ? (
          <Spinner />
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Analytic Account</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3 text-right">JE Line</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {(data || []).map((l, i) => (
                <tr key={i}>
                  <td className="px-4 py-3 font-mono">{l.analyticCode}</td>
                  <td className="px-4 py-3">{l.analyticName}</td>
                  <td className="px-4 py-3 text-right">{money(l.amount)}</td>
                  <td className="px-4 py-3 text-right">{l.journalEntryLineId}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
