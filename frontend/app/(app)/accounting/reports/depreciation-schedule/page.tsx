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
  assetName: string;
  category?: string;
  acquisitionDate: string;
  purchaseValue: number;
  salvageValue: number;
  accumulatedDepreciation: number;
  bookValue: number;
  method: string;
  state: string;
}

export default function DepreciationSchedulePage() {
  const t = useT();
  const { data, isLoading } = useQuery({
    queryKey: ["depreciation-schedule"],
    queryFn: () => api<Line[]>("/api/reports/depreciation-schedule"),
  });

  return (
    <div>
      <ReportBreadcrumb current={t("pages.depreciationSchedule.title")} />
      <TranslatedPageHeader
        titleKey="pages.depreciationSchedule.title"
        subtitleKey="pages.depreciationSchedule.subtitle"
      />
      <ExportButtons exportPath="/api/reports/depreciation-schedule" filenameBase="depreciation-schedule" />
      <div className="card overflow-hidden">
        {isLoading ? (
          <Spinner />
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
              <tr>
                <th className="px-4 py-3">Asset</th>
                <th className="px-4 py-3">Acquisition</th>
                <th className="px-4 py-3 text-right">Purchase</th>
                <th className="px-4 py-3 text-right">Accum. Dep.</th>
                <th className="px-4 py-3 text-right">Book Value</th>
                <th className="px-4 py-3">State</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {(data || []).map((l, i) => (
                <tr key={i}>
                  <td className="px-4 py-3">{l.assetName}</td>
                  <td className="px-4 py-3">{l.acquisitionDate}</td>
                  <td className="px-4 py-3 text-right">{money(l.purchaseValue)}</td>
                  <td className="px-4 py-3 text-right">{money(l.accumulatedDepreciation)}</td>
                  <td className="px-4 py-3 text-right">{money(l.bookValue)}</td>
                  <td className="px-4 py-3">{l.state}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
