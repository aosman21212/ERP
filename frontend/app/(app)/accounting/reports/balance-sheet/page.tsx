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
  debit: number;
  credit: number;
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

function ReportView({ report }: { report: FinancialReport }) {
  return (
    <div className="space-y-6">
      {report.sections.map((section) => (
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
                  <th className="px-4 py-2 text-right">Balance</th>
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
      <div className="flex justify-end rounded-lg border border-violet-200 bg-violet-50 px-4 py-3 text-sm">
        <span className="mr-4 text-gray-600">Check (Assets − Liabilities − Equity):</span>
        <strong className={Math.abs(report.total) < 0.01 ? "text-emerald-700" : "text-red-600"}>
          {money(report.total)}
        </strong>
      </div>
    </div>
  );
}

export default function BalanceSheetPage() {
  const t = useT();
  const { data, isLoading } = useQuery({
    queryKey: ["balance-sheet"],
    queryFn: () => api<FinancialReport>("/api/reports/balance-sheet"),
  });

  return (
    <div>
      <ReportBreadcrumb current={t("pages.balanceSheet.title")} />
      <PageHeader
        title={t("pages.balanceSheet.title")}
        subtitle={t("pages.balanceSheet.subtitle")}
        action={
          <Link href="/accounting/reports/profit-loss" className="btn-secondary">
            Profit &amp; Loss →
          </Link>
        }
      />
      <ExportButtons exportPath="/api/reports/balance-sheet" filenameBase="balance-sheet" />
      {isLoading ? <Spinner /> : data ? <ReportView report={data} /> : null}
    </div>
  );
}
