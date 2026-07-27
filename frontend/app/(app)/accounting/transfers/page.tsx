"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Account, Journal, JournalEntry, TransferRule } from "@/lib/types";
import { money } from "@/lib/format";
import { EmptyState, ErrorBox, Modal, PageHeader, Spinner } from "@/components/ui";
import { useSearchViewList } from "@/hooks/useSearchViewList";
import { transfersSearchView } from "@/lib/search-view-configs";
import { useT } from "@/lib/i18n/useT";

function canRunManual(rule: TransferRule): boolean {
  return rule.active && rule.amount != null && Number(rule.amount) > 0;
}

function runBlockedReason(rule: TransferRule): string | undefined {
  if (!rule.active) return "Rule is inactive. Edit the rule and set Active to Yes.";
  if (rule.amount == null || Number(rule.amount) <= 0) {
    return "Manual run requires a fixed amount greater than zero.";
  }
  return undefined;
}

export default function TransfersPage() {
  const t = useT();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<Partial<TransferRule>>({ name: "", active: true, frequency: "MANUAL" });
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [lastPostedEntryId, setLastPostedEntryId] = useState<number | null>(null);
  const [runningRuleId, setRunningRuleId] = useState<number | null>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);

  const { filtered, searchBar, emptyMessage, isLoading, total } = useSearchViewList<TransferRule>(
    transfersSearchView,
    ["transfer-rules"],
    "/api/transfer-rules"
  );
  const { data: journals } = useQuery({ queryKey: ["journals"], queryFn: () => api<Journal[]>("/api/journals") });
  const { data: accounts } = useQuery({ queryKey: ["accounts"], queryFn: () => api<Account[]>("/api/accounts") });

  const save = useMutation({
    mutationFn: (r: Partial<TransferRule>) =>
      r.id ? api(`/api/transfer-rules/${r.id}`, { method: "PUT", body: JSON.stringify(r) })
           : api("/api/transfer-rules", { method: "POST", body: JSON.stringify(r) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["transfer-rules"] }); setOpen(false); },
    onError: (e: any) => setError(e.message),
  });

  const run = useMutation({
    mutationFn: (id: number) => api<JournalEntry>(`/api/transfer-rules/${id}/run`, { method: "POST" }),
    onMutate: (id: number) => {
      setError(null);
      setSuccess(null);
      setRunningRuleId(id);
    },
    onSuccess: (entry) => {
      qc.invalidateQueries({ queryKey: ["journal-entries"] });
      qc.invalidateQueries({ queryKey: ["journal-items"] });
      qc.invalidateQueries({ queryKey: ["transfer-rules"] });
      setLastPostedEntryId(entry?.id ?? null);
      setSuccess(
        entry?.entryNumber
          ? `Transfer posted successfully (${entry.entryNumber}).`
          : "Transfer posted successfully."
      );
    },
    onError: (e: any) => setError(e.message),
    onSettled: () => setRunningRuleId(null),
  });

  useEffect(() => {
    if (success || error) {
      feedbackRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [success, error]);

  const remove = useMutation({
    mutationFn: (id: number) => api(`/api/transfer-rules/${id}`, { method: "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["transfer-rules"] }),
    onError: (e: any) => setError(e.message),
  });

  return (
    <div>
      <PageHeader
        title={t("pages.transfers.title")}
        subtitle={t("pages.transfers.subtitle")}
        action={
          <button
            className="btn-primary"
            onClick={() => {
              setForm({ name: "", active: true, frequency: "MANUAL" });
              setOpen(true);
            }}
          >
            + New Rule
          </button>
        }
      />
      {searchBar}
      <div ref={feedbackRef}>
        {error && <div className="mb-4"><ErrorBox message={error} /></div>}
        {success && (
          <div className="mb-4 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            <p>{success}</p>
            <Link
              href="/accounting/journal-items"
              className="mt-1 inline-block font-medium text-emerald-800 underline hover:text-emerald-900"
            >
              View journal items
              {lastPostedEntryId != null ? ` (entry #${lastPostedEntryId})` : ""}
            </Link>
          </div>
        )}
      </div>
      <div className="card overflow-hidden">
        {isLoading ? <Spinner /> : total === 0 && !emptyMessage ? <EmptyState message="No transfer rules." /> : filtered.length === 0 ? (
          <EmptyState message={emptyMessage || "No records match your filters."} />
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
              <tr><th className="px-4 py-3">Name</th><th className="px-4 py-3">From → To</th><th className="px-4 py-3 text-right">Amount</th><th className="px-4 py-3">Active</th><th></th></tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map((r) => (
                <tr key={r.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium">{r.name}</td>
                  <td className="px-4 py-3 text-gray-600">{r.sourceAccount?.code} → {r.destAccount?.code}</td>
                  <td className="px-4 py-3 text-right">{r.amount ? money(r.amount) : `${r.percent}%`}</td>
                  <td className="px-4 py-3">{r.active ? "Yes" : "No"}</td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      className="mr-3 text-brand hover:underline disabled:cursor-not-allowed disabled:text-gray-400"
                      disabled={
                        !canRunManual(r) ||
                        (run.isPending && runningRuleId === r.id) ||
                        r.id == null
                      }
                      title={runBlockedReason(r)}
                      onClick={() => {
                        if (r.id != null) run.mutate(r.id);
                      }}
                    >
                      {run.isPending && runningRuleId === r.id ? "Running..." : "Run"}
                    </button>
                    <button className="mr-3 text-brand hover:underline" onClick={() => { setForm(r); setOpen(true); }}>Edit</button>
                    <button className="text-red-600 hover:underline" onClick={() => { if (confirm(`Delete ${r.name}?`)) remove.mutate(r.id!); }}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title={form.id ? "Edit Rule" : "New Transfer Rule"} wide>
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save.mutate(form); }}>
          <div><label className="label">Name</label><input className="input" required value={form.name || ""} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div className="grid grid-cols-2 gap-4">
            <div><label className="label">Journal</label>
              <select className="input" required value={form.journal?.id ?? ""} onChange={(e) => setForm({ ...form, journal: journals?.find(j => j.id === Number(e.target.value)) })}>
                <option value="">Select...</option>{journals?.map((j) => <option key={j.id} value={j.id}>{j.name}</option>)}
              </select></div>
            <div><label className="label">Amount</label><input className="input" type="number" step="0.01" min="0.01" required value={form.amount ?? ""} onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })} /></div>
            <div><label className="label">Source Account</label>
              <select className="input" required value={form.sourceAccount?.id ?? ""} onChange={(e) => setForm({ ...form, sourceAccount: accounts?.find(a => a.id === Number(e.target.value)) })}>
                <option value="">Select...</option>{accounts?.map((a) => <option key={a.id} value={a.id}>{a.code} {a.name}</option>)}
              </select></div>
            <div><label className="label">Destination Account</label>
              <select className="input" required value={form.destAccount?.id ?? ""} onChange={(e) => setForm({ ...form, destAccount: accounts?.find(a => a.id === Number(e.target.value)) })}>
                <option value="">Select...</option>{accounts?.map((a) => <option key={a.id} value={a.id}>{a.code} {a.name}</option>)}
              </select></div>
          </div>
          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input
              type="checkbox"
              checked={form.active !== false}
              onChange={(e) => setForm({ ...form, active: e.target.checked })}
            />
            Active (required for Run)
          </label>
          <div className="flex justify-end gap-2"><button type="button" className="btn-secondary" onClick={() => setOpen(false)}>Cancel</button>
            <button type="submit" className="btn-primary">Save</button></div>
        </form>
      </Modal>
    </div>
  );
}
