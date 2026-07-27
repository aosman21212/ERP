"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { money } from "@/lib/format";
import { Spinner } from "@/components/ui";
import { TranslatedPageHeader } from "@/components/TranslatedPageHeader";
import { ReportBreadcrumb } from "@/components/ReportBreadcrumb";
import { ExportButtons } from "@/components/ExportButtons";
import { useT } from "@/lib/i18n/useT";

interface FinancialReport {
  title: string;
  sections: { name: string; lines: { code: string; name: string; balance: number }[]; subtotal: number }[];
  total: number;
}

export default function CashFlowPage() {
  const t = useT();
  const { data, isLoading } = useQuery({
    queryKey: ["cash-flow"],
    queryFn: () => api<FinancialReport>("/api/reports/cash-flow"),
  });

  return (
    <div>
      <ReportBreadcrumb current={t("pages.cashFlow.title")} />
      <TranslatedPageHeader titleKey="pages.cashFlow.title" subtitleKey="pages.cashFlow.subtitle" />
      <ExportButtons exportPath="/api/reports/cash-flow" filenameBase="cash-flow" />
      {isLoading ? (
        <Spinner />
      ) : data ? (
        <div className="space-y-6">
          {data.sections.map((section) => (
            <div key={section.name} className="card overflow-hidden">
              <div className="border-b bg-gray-50 px-4 py-3 font-semibold">{section.name}</div>
              <table className="w-full text-sm">
                <thead className="text-left text-xs uppercase text-gray-500">
                  <tr>
                    <th className="px-4 py-2">Code</th>
                    <th className="px-4 py-2">Account / Entry</th>
                    <th className="px-4 py-2 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {section.lines.map((l, i) => (
                    <tr key={i}>
                      <td className="px-4 py-2 font-mono text-xs">{l.code}</td>
                      <td className="px-4 py-2">{l.name}</td>
                      <td className="px-4 py-2 text-right">{money(l.balance)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="bg-gray-50 font-semibold">
                    <td className="px-4 py-2" colSpan={2}>
                      Subtotal
                    </td>
                    <td className="px-4 py-2 text-right">{money(section.subtotal)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          ))}
          <div className="text-right text-sm">
            Net cash change: <strong>{money(data.total)}</strong>
          </div>
        </div>
      ) : null}
    </div>
  );
}
