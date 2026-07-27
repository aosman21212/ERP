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
  name: string;
  scheduleType: string;
  startDate: string;
  endDate: string;
  totalAmount: number;
  recognizedAmount: number;
  remaining: number;
  state: string;
}

function DeferredPage({
  endpoint,
  titleKey,
  subtitleKey,
  filenameBase,
}: {
  endpoint: string;
  titleKey: string;
  subtitleKey: string;
  filenameBase: string;
}) {
  const t = useT();
  const { data, isLoading } = useQuery({
    queryKey: [endpoint],
    queryFn: () => api<Line[]>(endpoint),
  });

  return (
    <div>
      <ReportBreadcrumb current={t(titleKey)} />
      <TranslatedPageHeader titleKey={titleKey} subtitleKey={subtitleKey} />
      <ExportButtons exportPath={endpoint} filenameBase={filenameBase} />
      <div className="card overflow-hidden">
        {isLoading ? (
          <Spinner />
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Start</th>
                <th className="px-4 py-3">End</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-4 py-3 text-right">Recognized</th>
                <th className="px-4 py-3 text-right">Remaining</th>
                <th className="px-4 py-3">State</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {(data || []).map((l, i) => (
                <tr key={i}>
                  <td className="px-4 py-3">{l.name}</td>
                  <td className="px-4 py-3">{l.startDate}</td>
                  <td className="px-4 py-3">{l.endDate}</td>
                  <td className="px-4 py-3 text-right">{money(l.totalAmount)}</td>
                  <td className="px-4 py-3 text-right">{money(l.recognizedAmount)}</td>
                  <td className="px-4 py-3 text-right">{money(l.remaining)}</td>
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

export default function DeferredRevenuePage() {
  return (
    <DeferredPage
      endpoint="/api/reports/deferred-revenue"
      titleKey="pages.deferredRevenue.title"
      subtitleKey="pages.deferredRevenue.subtitle"
      filenameBase="deferred-revenue"
    />
  );
}
