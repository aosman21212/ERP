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
  documentType: string;
  state: string;
  count: number;
  amountUntaxed: number;
  amountTax: number;
  amountTotal: number;
}

export default function InvoiceAnalysisPage() {
  const t = useT();
  const { data, isLoading } = useQuery({
    queryKey: ["invoice-analysis"],
    queryFn: () => api<Line[]>("/api/reports/invoice-analysis"),
  });

  return (
    <div>
      <ReportBreadcrumb current={t("pages.invoiceAnalysis.title")} />
      <TranslatedPageHeader titleKey="pages.invoiceAnalysis.title" subtitleKey="pages.invoiceAnalysis.subtitle" />
      <ExportButtons exportPath="/api/reports/invoice-analysis" filenameBase="invoice-analysis" />
      <div className="card overflow-hidden">
        {isLoading ? (
          <Spinner />
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
              <tr>
                <th className="px-4 py-3">Document</th>
                <th className="px-4 py-3">State</th>
                <th className="px-4 py-3 text-right">Count</th>
                <th className="px-4 py-3 text-right">Untaxed</th>
                <th className="px-4 py-3 text-right">Tax</th>
                <th className="px-4 py-3 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {(data || []).map((l, i) => (
                <tr key={i}>
                  <td className="px-4 py-3">{l.documentType}</td>
                  <td className="px-4 py-3">{l.state}</td>
                  <td className="px-4 py-3 text-right">{l.count}</td>
                  <td className="px-4 py-3 text-right">{money(l.amountUntaxed)}</td>
                  <td className="px-4 py-3 text-right">{money(l.amountTax)}</td>
                  <td className="px-4 py-3 text-right">{money(l.amountTotal)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
