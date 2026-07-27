"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { CompanySettings } from "@/lib/types";
import { ErrorBox, PageHeader, Spinner } from "@/components/ui";
import { useT } from "@/lib/i18n/useT";

interface AccountingPeriod {
  id: number;
  name: string;
  dateFrom: string;
  dateTo: string;
  state: string;
}

export default function FiscalPeriodsPage() {
  const t = useT();
  const qc = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const [fiscalYearStart, setFiscalYearStart] = useState("");
  const [fiscalYearEnd, setFiscalYearEnd] = useState("");
  const [taxReturnPeriodicity, setTaxReturnPeriodicity] = useState("MONTHLY");
  const year = new Date().getFullYear();

  const { data, isLoading } = useQuery({
    queryKey: ["company-settings"],
    queryFn: () => api<CompanySettings>("/api/company-settings"),
  });

  const { data: periods, isLoading: periodsLoading } = useQuery({
    queryKey: ["accounting-periods"],
    queryFn: () => api<AccountingPeriod[]>("/api/accounting-periods"),
  });

  useEffect(() => {
    if (!data) return;
    setFiscalYearStart(data.fiscalYearStart || "");
    setFiscalYearEnd(data.fiscalYearEnd || "");
    setTaxReturnPeriodicity(data.taxReturnPeriodicity || "MONTHLY");
  }, [data]);

  const save = useMutation({
    mutationFn: () =>
      api("/api/company-settings", {
        method: "PUT",
        body: JSON.stringify({
          ...data,
          fiscalYearStart: fiscalYearStart || null,
          fiscalYearEnd: fiscalYearEnd || null,
          taxReturnPeriodicity,
        }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["company-settings"] });
      qc.invalidateQueries({ queryKey: ["onboarding"] });
      setError(null);
    },
    onError: (e: any) => setError(e.message),
  });

  const ensureYear = useMutation({
    mutationFn: () => api(`/api/accounting-periods/ensure-year/${year}`, { method: "POST" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["accounting-periods"] }),
    onError: (e: any) => setError(e.message),
  });

  const closePeriod = useMutation({
    mutationFn: (id: number) => api(`/api/accounting-periods/${id}/close`, { method: "POST" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["accounting-periods"] }),
  });

  const reopenPeriod = useMutation({
    mutationFn: (id: number) => api(`/api/accounting-periods/${id}/reopen`, { method: "POST" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["accounting-periods"] }),
  });

  return (
    <div className="space-y-8">
      <PageHeader
        title={t("pages.fiscalPeriods.title")}
        subtitle={t("pages.fiscalPeriods.subtitle")}
      />
      {isLoading ? (
        <Spinner />
      ) : (
        <div className="card max-w-lg p-6">
          {error && (
            <div className="mb-4">
              <ErrorBox message={error} />
            </div>
          )}
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              save.mutate();
            }}
          >
            <div>
              <label className="label">Fiscal Year Start</label>
              <input
                type="date"
                className="input"
                value={fiscalYearStart}
                onChange={(e) => setFiscalYearStart(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="label">Fiscal Year End</label>
              <input
                type="date"
                className="input"
                value={fiscalYearEnd}
                onChange={(e) => setFiscalYearEnd(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="label">Tax Return Periodicity</label>
              <select
                className="input"
                value={taxReturnPeriodicity}
                onChange={(e) => setTaxReturnPeriodicity(e.target.value)}
              >
                <option value="MONTHLY">Monthly</option>
                <option value="QUARTERLY">Quarterly</option>
                <option value="YEARLY">Yearly</option>
              </select>
            </div>
            <button type="submit" className="btn-primary" disabled={save.isPending}>
              {save.isPending ? "Saving..." : "Save Fiscal Year Settings"}
            </button>
          </form>
        </div>
      )}

      <div>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Monthly periods ({year})</h2>
          <button type="button" className="btn-secondary" onClick={() => ensureYear.mutate()}>
            Generate months
          </button>
        </div>
        {periodsLoading ? (
          <Spinner />
        ) : (
          <div className="card overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-4 py-3">Period</th>
                  <th className="px-4 py-3">From</th>
                  <th className="px-4 py-3">To</th>
                  <th className="px-4 py-3">State</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {(periods || []).map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-3">{p.name}</td>
                    <td className="px-4 py-3">{p.dateFrom}</td>
                    <td className="px-4 py-3">{p.dateTo}</td>
                    <td className="px-4 py-3">{p.state}</td>
                    <td className="px-4 py-3 text-right">
                      {p.state === "OPEN" ? (
                        <button type="button" className="btn-secondary text-xs" onClick={() => closePeriod.mutate(p.id)}>
                          Close
                        </button>
                      ) : (
                        <button type="button" className="btn-secondary text-xs" onClick={() => reopenPeriod.mutate(p.id)}>
                          Reopen
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
