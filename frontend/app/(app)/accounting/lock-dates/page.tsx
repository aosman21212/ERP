"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { CompanySettings } from "@/lib/types";
import { ErrorBox, Spinner } from "@/components/ui";
import { TranslatedPageHeader } from "@/components/TranslatedPageHeader";

export default function LockDatesPage() {
  const qc = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const [lockDate, setLockDate] = useState("");
  const [adviserLockDate, setAdviserLockDate] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["company-settings"],
    queryFn: () => api<CompanySettings>("/api/company-settings"),
  });

  useEffect(() => {
    if (data) {
      setLockDate(data.lockDate || "");
      setAdviserLockDate(data.adviserLockDate || "");
    }
  }, [data]);

  const save = useMutation({
    mutationFn: () => api("/api/company-settings", {
      method: "PUT",
      body: JSON.stringify({
        ...data,
        lockDate: lockDate || null,
        adviserLockDate: adviserLockDate || null,
      }),
    }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["company-settings"] }); setError(null); },
    onError: (e: any) => setError(e.message),
  });

  return (
    <div>
      <TranslatedPageHeader titleKey="pages.lockDates.title" subtitleKey="pages.lockDates.subtitle" />
      {isLoading ? <Spinner /> : (
        <div className="card max-w-lg p-6">
          {error && <div className="mb-4"><ErrorBox message={error} /></div>}
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
            <div>
              <label className="label">Hard Lock Date</label>
              <input type="date" className="input" value={lockDate} onChange={(e) => setLockDate(e.target.value)} />
              <p className="mt-1 text-xs text-gray-500">No one can post entries on or before this date.</p>
            </div>
            <div>
              <label className="label">Adviser Lock Date</label>
              <input type="date" className="input" value={adviserLockDate} onChange={(e) => setAdviserLockDate(e.target.value)} />
              <p className="mt-1 text-xs text-gray-500">Reserved for adviser-level restrictions.</p>
            </div>
            <button type="submit" className="btn-primary" disabled={save.isPending}>
              {save.isPending ? "Saving..." : "Save Lock Dates"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
