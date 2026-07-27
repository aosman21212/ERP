"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { money } from "@/lib/format";
import { Spinner } from "@/components/ui";
import { TranslatedPageHeader } from "@/components/TranslatedPageHeader";
import { ReportBreadcrumb } from "@/components/ReportBreadcrumb";
import { ExportButtons } from "@/components/ExportButtons";
import { useT } from "@/lib/i18n/useT";

interface AgedLine {
  partnerName: string;
  documentName: string;
  amount: number;
  daysOverdue: number;
  bucket: string;
}

export default function AgedPayablePage() {
  const t = useT();
  const { data, isLoading } = useQuery({
    queryKey: ["aged-payable"],
    queryFn: () => api<AgedLine[]>("/api/reports/aged-payable"),
  });

  return (
    <div>
      <ReportBreadcrumb current={t("pages.agedPayable.title")} />
      <TranslatedPageHeader titleKey="pages.agedPayable.title" subtitleKey="pages.agedPayable.subtitle" />
      <ExportButtons exportPath="/api/reports/aged-payable" filenameBase="aged-payable" />
      <div className="card overflow-hidden">
        {isLoading ? (
          <Spinner />
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
              <tr>
                <th className="px-4 py-3">Vendor</th>
                <th className="px-4 py-3">Bill</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3">Bucket</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {(data || []).map((l, i) => (
                <tr key={i}>
                  <td className="px-4 py-3">{l.partnerName}</td>
                  <td className="px-4 py-3">{l.documentName}</td>
                  <td className="px-4 py-3 text-right">{money(l.amount)}</td>
                  <td className="px-4 py-3">{l.bucket}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
