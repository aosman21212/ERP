"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { money } from "@/lib/format";
import { EmptyState, Spinner } from "@/components/ui";
import { TranslatedPageHeader } from "@/components/TranslatedPageHeader";
import { useSearchViewList } from "@/hooks/useSearchViewList";
import { deferredSearchView } from "@/lib/search-view-configs";

interface DeferredSchedule {
  id: number;
  name: string;
  scheduleType: string;
  startDate: string;
  endDate: string;
  totalAmount: number;
  recognizedAmount: number;
  state: string;
}

export default function DeferredPage() {
  const qc = useQueryClient();
  const [form, setForm] = useState({
    name: "Deferred revenue",
    scheduleType: "REVENUE",
    startDate: "2026-01-01",
    endDate: "2026-12-31",
    totalAmount: "12000",
    sourceAccountId: 0,
    destAccountId: 0,
    journalId: 0,
  });

  const { filtered, searchBar, emptyMessage, isLoading, total } = useSearchViewList<DeferredSchedule>(
    deferredSearchView,
    ["deferred"],
    "/api/deferred-schedules"
  );

  const create = useMutation({
    mutationFn: () =>
      api("/api/deferred-schedules", {
        method: "POST",
        body: JSON.stringify({
          ...form,
          totalAmount: Number(form.totalAmount),
          sourceAccountId: form.sourceAccountId || null,
          destAccountId: form.destAccountId || null,
          journalId: form.journalId || null,
        }),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["deferred"] }),
  });

  const recognize = useMutation({
    mutationFn: (id: number) => api(`/api/deferred-schedules/${id}/recognize`, { method: "POST" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["deferred"] }),
  });

  return (
    <div>
      <TranslatedPageHeader titleKey="pages.deferred.title" subtitleKey="pages.deferred.subtitle" />
      <div className="card mb-6 space-y-2 p-4">
        <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <select className="input" value={form.scheduleType} onChange={(e) => setForm({ ...form, scheduleType: e.target.value })}>
          <option value="REVENUE">Deferred Revenue</option>
          <option value="EXPENSE">Deferred Expense</option>
        </select>
        <button className="btn-primary" onClick={() => create.mutate()}>
          Create Schedule
        </button>
      </div>
      {searchBar}
      <div className="card overflow-hidden">
        {isLoading ? (
          <Spinner />
        ) : total === 0 && !emptyMessage ? (
          <EmptyState message="No deferred schedules yet." />
        ) : filtered.length === 0 ? (
          <EmptyState message={emptyMessage || "No records match your filters."} />
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-4 py-3 text-right">Recognized</th>
                <th className="px-4 py-3">State</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map((s) => (
                <tr key={s.id}>
                  <td className="px-4 py-3">{s.name}</td>
                  <td className="px-4 py-3">{s.scheduleType}</td>
                  <td className="px-4 py-3 text-right">{money(s.totalAmount)}</td>
                  <td className="px-4 py-3 text-right">{money(s.recognizedAmount)}</td>
                  <td className="px-4 py-3">{s.state}</td>
                  <td className="px-4 py-3">
                    {s.state !== "DONE" && (
                      <button className="text-brand hover:underline" onClick={() => recognize.mutate(s.id)}>
                        Recognize
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
