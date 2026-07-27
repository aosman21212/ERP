"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Journal } from "@/lib/types";
import { Spinner } from "@/components/ui";
import { TranslatedPageHeader } from "@/components/TranslatedPageHeader";

interface Closing {
  id: number;
  fiscalYearEnd: string;
  state: string;
  closedAt?: string;
}

export default function YearEndPage() {
  const qc = useQueryClient();
  const [journalId, setJournalId] = useState("");
  const [yearEnd, setYearEnd] = useState("2025-12-31");

  const { data: journals } = useQuery({
    queryKey: ["journals"],
    queryFn: () => api<Journal[]>("/api/journals"),
  });
  const { data, isLoading } = useQuery({
    queryKey: ["year-end"],
    queryFn: () => api<Closing[]>("/api/year-end-closings"),
  });

  const close = useMutation({
    mutationFn: () =>
      api("/api/year-end-closings", {
        method: "POST",
        body: JSON.stringify({ fiscalYearEnd: yearEnd, journalId: Number(journalId) }),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["year-end"] }),
  });

  return (
    <div>
      <TranslatedPageHeader titleKey="pages.yearEnd.title" subtitleKey="pages.yearEnd.subtitle" />
      <div className="card mb-6 flex flex-wrap gap-3 p-4">
        <input type="date" className="input w-44" value={yearEnd} onChange={(e) => setYearEnd(e.target.value)} />
        <select className="input w-48" value={journalId} onChange={(e) => setJournalId(e.target.value)}>
          <option value="">Misc journal…</option>
          {(journals || []).filter((j) => j.type === "GENERAL").map((j) => (
            <option key={j.id} value={j.id}>
              {j.code} — {j.name}
            </option>
          ))}
        </select>
        <button className="btn-primary" disabled={!journalId || close.isPending} onClick={() => close.mutate()}>
          Run Closing Entry
        </button>
      </div>
      <div className="card overflow-hidden">
        {isLoading ? <Spinner /> : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
              <tr>
                <th className="px-4 py-3">Fiscal Year End</th>
                <th className="px-4 py-3">State</th>
                <th className="px-4 py-3">Closed At</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {(data || []).map((c) => (
                <tr key={c.id}>
                  <td className="px-4 py-3">{c.fiscalYearEnd}</td>
                  <td className="px-4 py-3">{c.state}</td>
                  <td className="px-4 py-3">{c.closedAt ? c.closedAt.slice(0, 19) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
