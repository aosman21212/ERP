"use client";

import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";

export interface OnboardingStatus {
  accountingDismissed: boolean;
  invoicingDismissed: boolean;
  fiscalPeriodsConfigured: boolean;
  bankAccountConfigured: boolean;
  taxesConfigured: boolean;
  chartOfAccountsConfigured: boolean;
  openingBalancesSet: boolean;
  companyDataConfigured: boolean;
  documentLayoutConfigured: boolean;
  hasInvoice: boolean;
  onlinePaymentsConfigured: boolean;
  accountingStepsDone: number;
  accountingStepsTotal: number;
  invoicingStepsDone: number;
  invoicingStepsTotal: number;
}

type Step = {
  key: string;
  title: string;
  description: string;
  href: string;
  done: boolean;
};

export function AccountingOnboardingBanner() {
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ["onboarding"],
    queryFn: () => api<OnboardingStatus>("/api/onboarding"),
  });

  const dismiss = useMutation({
    mutationFn: () => api("/api/onboarding/accounting/dismiss", { method: "POST" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["onboarding"] }),
  });

  if (!data || data.accountingDismissed) return null;
  if (data.accountingStepsDone >= data.accountingStepsTotal) return null;

  const steps: Step[] = [
    {
      key: "periods",
      title: "Accounting Periods",
      description: "Set fiscal year dates and tax return periodicity",
      href: "/accounting/fiscal-periods",
      done: data.fiscalPeriodsConfigured,
    },
    {
      key: "bank",
      title: "Bank Account",
      description: "Configure your bank account and journal",
      href: "/settings/bank-accounts",
      done: data.bankAccountConfigured,
    },
    {
      key: "taxes",
      title: "Taxes",
      description: "Review taxes, or install the Saudi Arabia package under Company Data",
      href: "/settings/company",
      done: data.taxesConfigured,
    },
    {
      key: "coa",
      title: "Chart of Accounts",
      description: "Review accounts and set opening balances",
      href: "/accounting/accounts",
      done: data.chartOfAccountsConfigured && data.openingBalancesSet,
    },
  ];

  const pct = Math.round((data.accountingStepsDone / data.accountingStepsTotal) * 100);

  return (
    <div className="mb-6 overflow-hidden rounded-xl border border-violet-200 bg-gradient-to-br from-violet-50 to-white shadow-sm">
      <div className="flex items-start justify-between gap-4 border-b border-violet-100 px-5 py-4">
        <div>
          <div className="text-sm font-semibold text-violet-900">Get started with Accounting</div>
          <p className="mt-0.5 text-xs text-violet-700">
            Complete these steps to configure your books ({data.accountingStepsDone}/
            {data.accountingStepsTotal})
          </p>
        </div>
        <button
          className="text-xs text-violet-500 hover:text-violet-800"
          onClick={() => dismiss.mutate()}
          type="button"
        >
          Close
        </button>
      </div>
      <div className="h-1.5 bg-violet-100">
        <div className="h-1.5 bg-violet-600 transition-all" style={{ width: `${pct}%` }} />
      </div>
      <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map((s, i) => (
          <Link
            key={s.key}
            href={s.href}
            className={`rounded-lg border p-3 transition hover:shadow-sm ${
              s.done ? "border-emerald-200 bg-emerald-50" : "border-gray-200 bg-white"
            }`}
          >
            <div className="flex items-center gap-2 text-xs font-medium text-gray-500">
              <span
                className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold ${
                  s.done ? "bg-emerald-600 text-white" : "bg-violet-100 text-violet-800"
                }`}
              >
                {s.done ? "✓" : i + 1}
              </span>
              Step {i + 1}
            </div>
            <div className="mt-2 text-sm font-semibold text-gray-900">{s.title}</div>
            <p className="mt-1 text-xs text-gray-500">{s.description}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}

export function InvoicingOnboardingBanner({ onCreateInvoice }: { onCreateInvoice?: () => void }) {
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ["onboarding"],
    queryFn: () => api<OnboardingStatus>("/api/onboarding"),
  });

  const dismiss = useMutation({
    mutationFn: () => api("/api/onboarding/invoicing/dismiss", { method: "POST" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["onboarding"] }),
  });

  if (!data || data.invoicingDismissed) return null;
  if (data.invoicingStepsDone >= data.invoicingStepsTotal) return null;

  const steps: Step[] = [
    {
      key: "company",
      title: "Company Data",
      description: "Name, address, VAT and contact details",
      href: "/settings/company",
      done: data.companyDataConfigured,
    },
    {
      key: "layout",
      title: "Documents Layout",
      description: "Logo, colors, footer and terms link",
      href: "/settings/document-layout",
      done: data.documentLayoutConfigured,
    },
    {
      key: "invoice",
      title: "Create Invoice",
      description: "Issue your first customer invoice",
      href: "/sales/invoices",
      done: data.hasInvoice,
    },
    {
      key: "payments",
      title: "Online Payments",
      description: "Enable payment providers",
      href: "/settings/payment-providers",
      done: data.onlinePaymentsConfigured,
    },
  ];

  const pct = Math.round((data.invoicingStepsDone / data.invoicingStepsTotal) * 100);

  return (
    <div className="mb-6 overflow-hidden rounded-xl border border-sky-200 bg-gradient-to-br from-sky-50 to-white shadow-sm">
      <div className="flex items-start justify-between gap-4 border-b border-sky-100 px-5 py-4">
        <div>
          <div className="text-sm font-semibold text-sky-900">Get started with Invoicing</div>
          <p className="mt-0.5 text-xs text-sky-700">
            Set up company details and create invoices ({data.invoicingStepsDone}/
            {data.invoicingStepsTotal})
          </p>
        </div>
        <button
          className="text-xs text-sky-500 hover:text-sky-800"
          onClick={() => dismiss.mutate()}
          type="button"
        >
          Close
        </button>
      </div>
      <div className="h-1.5 bg-sky-100">
        <div className="h-1.5 bg-sky-600 transition-all" style={{ width: `${pct}%` }} />
      </div>
      <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map((s, i) => {
          const inner = (
            <>
              <div className="flex items-center gap-2 text-xs font-medium text-gray-500">
                <span
                  className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold ${
                    s.done ? "bg-emerald-600 text-white" : "bg-sky-100 text-sky-800"
                  }`}
                >
                  {s.done ? "✓" : i + 1}
                </span>
                Step {i + 1}
              </div>
              <div className="mt-2 text-sm font-semibold text-gray-900">{s.title}</div>
              <p className="mt-1 text-xs text-gray-500">{s.description}</p>
            </>
          );
          if (s.key === "invoice" && onCreateInvoice && !s.done) {
            return (
              <button
                key={s.key}
                type="button"
                onClick={onCreateInvoice}
                className="rounded-lg border border-gray-200 bg-white p-3 text-left transition hover:shadow-sm"
              >
                {inner}
              </button>
            );
          }
          return (
            <Link
              key={s.key}
              href={s.href}
              className={`rounded-lg border p-3 transition hover:shadow-sm ${
                s.done ? "border-emerald-200 bg-emerald-50" : "border-gray-200 bg-white"
              }`}
            >
              {inner}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
