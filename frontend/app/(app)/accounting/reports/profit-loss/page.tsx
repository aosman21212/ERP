"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { api } from "@/lib/api";
import { money } from "@/lib/format";
import { PageHeader, Spinner } from "@/components/ui";
import { ReportBreadcrumb } from "@/components/ReportBreadcrumb";
import { ExportButtons } from "@/components/ExportButtons";
import { useT } from "@/lib/i18n/useT";

interface AccountBalance {
  accountId: number;
  code: string;
  name: string;
  type: string;
  balance: number;
}

interface ReportSection {
  name: string;
  lines: AccountBalance[];
  subtotal: number;
}

interface FinancialReport {
  title: string;
  sections: ReportSection[];
  total: number;
}

export default function ProfitLossPage() {
  const t = useT();
  const { data, isLoading } = useQuery({
    queryKey: ["profit-loss"],
    queryFn: () => api<FinancialReport>("/api/reports/profit-loss"),
  });

  return (
    <div>
      <ReportBreadcrumb current={t("pages.profitLoss.title")} />
      <PageHeader
        title={t("pages.profitLoss.title")}
        subtitle={t("pages.profitLoss.subtitle")}
        action={
          <Link href="/accounting/reports/balance-sheet" className="btn-secondary">
            ← Balance Sheet
          </Link>
        }
      />
      <ExportButtons exportPath="/api/reports/profit-loss" filenameBase="profit-loss" />
      {isLoading ? (
        <Spinner />
      ) : data ? (
        <div className="space-y-6">
          {data.sections.map((section) => (
            <div key={section.name} className="card overflow-hidden">
              <div className="border-b bg-gray-50 px-4 py-3 font-semibold">{section.name}</div>
              {!section.lines.length ? (
                <p className="px-4 py-6 text-sm text-gray-500">No activity.</p>
              ) : (
                <table className="w-full text-sm">
                  <thead className="text-left text-xs uppercase text-gray-500">
                    <tr>
                      <th className="px-4 py-2">Code</th>
                      <th className="px-4 py-2">Account</th>
                      <th className="px-4 py-2 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {section.lines.map((l) => (
                      <tr key={l.accountId}>
                        <td className="px-4 py-2 font-mono text-xs">{l.code}</td>
                        <td className="px-4 py-2">{l.name}</td>
                        <td className="px-4 py-2 text-right font-medium">{money(l.balance)}</td>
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
              )}
            </div>
          ))}
          <div className="flex justify-end rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3">
            <span className="mr-4 text-sm text-gray-600">Net profit / loss:</span>
            <strong className={`text-lg ${data.total >= 0 ? "text-emerald-700" : "text-red-600"}`}>
              {money(data.total)}
            </strong>
          </div>
        </div>
      ) : null}
    </div>
  );
}
