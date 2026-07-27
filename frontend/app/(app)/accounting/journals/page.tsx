"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Account, Journal } from "@/lib/types";
import { EmptyState, ErrorBox, Modal, PageHeader, Spinner } from "@/components/ui";
import GroupedTable from "@/components/GroupedTable";
import { useSearchViewList } from "@/hooks/useSearchViewList";
import { journalsSearchView } from "@/lib/search-view-configs";
import { useT } from "@/lib/i18n/useT";

const TYPES = ["SALE", "PURCHASE", "BANK", "CASH", "GENERAL"];

export default function JournalsPage() {
  const t = useT();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<Partial<Journal>>({ code: "", name: "", type: "GENERAL" });
  const [error, setError] = useState<string | null>(null);

  const { filtered, grouped, searchBar, emptyMessage, isLoading, total } = useSearchViewList<Journal>(
    journalsSearchView,
    ["journals"],
    "/api/journals"
  );
  const { data: accounts } = useQuery({ queryKey: ["accounts"], queryFn: () => api<Account[]>("/api/accounts") });

  const save = useMutation({
    mutationFn: (j: Partial<Journal>) =>
      j.id ? api(`/api/journals/${j.id}`, { method: "PUT", body: JSON.stringify(j) })
           : api("/api/journals", { method: "POST", body: JSON.stringify(j) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["journals"] }); setOpen(false); },
    onError: (e: any) => setError(e.message),
  });

  const remove = useMutation({
    mutationFn: (id: number) => api(`/api/journals/${id}`, { method: "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["journals"] }),
    onError: (e: any) => alert(e.message),
  });

  return (
    <div>
      <PageHeader
        title={t("pages.journals.title")}
        subtitle={t("pages.journals.subtitle")}
        action={
          <button
            className="btn-primary"
            onClick={() => {
              setForm({ code: "", name: "", type: "GENERAL" });
              setOpen(true);
            }}
          >
            + New Journal
          </button>
        }
      />
      {searchBar}
      <div className="card overflow-hidden">
        {isLoading ? <Spinner /> : total === 0 && !emptyMessage ? <EmptyState message="No journals." /> : filtered.length === 0 ? (
          <EmptyState message={emptyMessage || "No records match your filters."} />
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
              <tr><th className="px-4 py-3">Code</th><th className="px-4 py-3">Name</th><th className="px-4 py-3">Type</th><th></th></tr>
            </thead>
            <GroupedTable
              grouped={grouped}
              colSpan={4}
              renderRow={(j) => (
                <tr key={j.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-mono">{j.code}</td>
                  <td className="px-4 py-3 font-medium">{j.name}</td>
                  <td className="px-4 py-3"><span className="badge bg-gray-100 text-gray-700">{j.type}</span></td>
                  <td className="px-4 py-3 text-right">
                    <button className="mr-3 text-brand hover:underline" onClick={() => { setForm(j); setOpen(true); }}>Edit</button>
                    <button className="text-red-600 hover:underline" onClick={() => { if (confirm(`Delete journal ${j.code}?`)) remove.mutate(j.id); }}>Delete</button>
                  </td>
                </tr>
              )}
            />
          </table>
        )}
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title={form.id ? "Edit Journal" : "New Journal"}>
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save.mutate(form); }}>
          {error && <ErrorBox message={error} />}
          <div className="grid grid-cols-2 gap-4">
            <div><label className="label">Code</label><input className="input" required value={form.code || ""} onChange={(e) => setForm({ ...form, code: e.target.value })} /></div>
            <div><label className="label">Type</label>
              <select className="input" value={form.type || "GENERAL"} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                {TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
          </div>
          <div><label className="label">Name</label><input className="input" required value={form.name || ""} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div><label className="label">Default Account</label>
            <select className="input" value={form.defaultAccountId ?? form.defaultAccount?.id ?? ""} onChange={(e) => {
              const acc = accounts?.find(a => a.id === Number(e.target.value));
              setForm({ ...form, defaultAccountId: acc?.id, defaultAccount: acc });
            }}>
              <option value="">-</option>
              {accounts?.map((a) => <option key={a.id} value={a.id}>{a.code} {a.name}</option>)}
            </select>
          </div>
          <div className="flex justify-end gap-2"><button type="button" className="btn-secondary" onClick={() => setOpen(false)}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={save.isPending}>Save</button></div>
        </form>
      </Modal>
    </div>
  );
}
