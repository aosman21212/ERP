"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { money } from "@/lib/format";
import { Spinner } from "@/components/ui";
import { TranslatedPageHeader } from "@/components/TranslatedPageHeader";
import { ReportBreadcrumb } from "@/components/ReportBreadcrumb";
import { ExportButtons } from "@/components/ExportButtons";

interface TaxLine {
  taxId: number;
  taxName: string;
  taxAmount: number;
}

export default function TaxReturnPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["tax-return"],
    queryFn: () => api<TaxLine[]>("/api/reports/tax-return"),
  });

  return (
    <div>
      <ReportBreadcrumb current="Tax Return (VAT)" />
      <TranslatedPageHeader titleKey="pages.taxReturn.title" subtitleKey="pages.taxReturn.subtitle" />
      <ExportButtons exportPath="/api/reports/tax-return" filenameBase="tax-return" />
      <div className="card overflow-hidden">
        {isLoading ? (
          <Spinner />
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
              <tr>
                <th className="px-4 py-3">Tax Account</th>
                <th className="px-4 py-3 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {(data || []).map((l) => (
                <tr key={l.taxId}>
                  <td className="px-4 py-3">{l.taxName}</td>
                  <td className="px-4 py-3 text-right">{money(l.taxAmount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
