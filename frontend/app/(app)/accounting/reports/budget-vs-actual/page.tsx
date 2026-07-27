"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { money } from "@/lib/format";
import { ReportBreadcrumb } from "@/components/ReportBreadcrumb";
import { Spinner } from "@/components/ui";
import { TranslatedPageHeader } from "@/components/TranslatedPageHeader";
import { ExportButtons } from "@/components/ExportButtons";
import { useT } from "@/lib/i18n/useT";

interface Line {
  accountId: number;
  accountCode: string;
  accountName: string;
  planned: number;
  actual: number;
  variance: number;
}

export default function BudgetVsActualPage() {
  const t = useT();
  const { data: budgets } = useQuery({
    queryKey: ["budgets"],
    queryFn: () => api<any[]>("/api/budgets"),
  });
  const budgetId = budgets?.[0]?.id;

  const { data, isLoading } = useQuery({
    queryKey: ["budget-vs-actual", budgetId],
    queryFn: () => api<Line[]>(`/api/reports/budget-vs-actual?budgetId=${budgetId}`),
    enabled: !!budgetId,
  });

  return (
    <div>
      <ReportBreadcrumb current={t("pages.budgetVsActual.title")} />
      <TranslatedPageHeader titleKey="pages.budgetVsActual.title" subtitleKey="pages.budgetVsActual.subtitle" />
      {budgetId && (
        <ExportButtons
          exportPath="/api/reports/budget-vs-actual"
          filenameBase="budget-vs-actual"
          query={{ budgetId }}
        />
      )}
      {!budgetId ? (
        <p className="text-sm text-gray-500">{t("pages.budgetVsActual.noBudget")}</p>
      ) : isLoading ? (
        <Spinner />
      ) : (
        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
              <tr>
                <th className="px-4 py-3">Account</th>
                <th className="px-4 py-3 text-right">Planned</th>
                <th className="px-4 py-3 text-right">Actual</th>
                <th className="px-4 py-3 text-right">Variance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {(data || []).map((l) => (
                <tr key={l.accountId}>
                  <td className="px-4 py-3 font-mono text-xs">
                    {l.accountCode} {l.accountName}
                  </td>
                  <td className="px-4 py-3 text-right">{money(l.planned)}</td>
                  <td className="px-4 py-3 text-right">{money(l.actual)}</td>
                  <td className="px-4 py-3 text-right">{money(l.variance)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
