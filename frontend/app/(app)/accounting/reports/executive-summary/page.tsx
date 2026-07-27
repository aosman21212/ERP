"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { money } from "@/lib/format";
import { Spinner } from "@/components/ui";
import { TranslatedPageHeader } from "@/components/TranslatedPageHeader";
import { ReportBreadcrumb } from "@/components/ReportBreadcrumb";
import { ExportButtons } from "@/components/ExportButtons";
import { useT } from "@/lib/i18n/useT";

interface Kpi {
  name: string;
  value: number;
  group: string;
}

interface Summary {
  title: string;
  kpis: Kpi[];
}

export default function ExecutiveSummaryPage() {
  const t = useT();
  const { data, isLoading } = useQuery({
    queryKey: ["executive-summary"],
    queryFn: () => api<Summary>("/api/reports/executive-summary"),
  });

  const groups = Array.from(new Set((data?.kpis || []).map((k) => k.group)));

  return (
    <div>
      <ReportBreadcrumb current={t("pages.executiveSummary.title")} />
      <TranslatedPageHeader titleKey="pages.executiveSummary.title" subtitleKey="pages.executiveSummary.subtitle" />
      <ExportButtons exportPath="/api/reports/executive-summary" filenameBase="executive-summary" />
      {isLoading ? (
        <Spinner />
      ) : (
        <div className="space-y-6">
          {groups.map((group) => (
            <div key={group} className="card overflow-hidden">
              <div className="border-b bg-gray-50 px-4 py-3 font-semibold">{group}</div>
              <table className="w-full text-sm">
                <tbody className="divide-y divide-gray-100">
                  {(data?.kpis || [])
                    .filter((k) => k.group === group)
                    .map((k) => (
                      <tr key={k.name}>
                        <td className="px-4 py-3">{k.name}</td>
                        <td className="px-4 py-3 text-right font-medium">{money(k.value)}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
