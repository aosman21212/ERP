"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { AnalyticAccount } from "@/lib/types";
import { EmptyState, Modal, PageHeader, Spinner } from "@/components/ui";
import { useSearchViewList } from "@/hooks/useSearchViewList";
import { analyticAccountsSearchView } from "@/lib/search-view-configs";
import { useT } from "@/lib/i18n/useT";

export default function AnalyticAccountsPage() {
  const t = useT();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<Partial<AnalyticAccount>>({ code: "", name: "", active: true });

  const { filtered, searchBar, emptyMessage, isLoading, total } = useSearchViewList<AnalyticAccount>(
    analyticAccountsSearchView,
    ["analytic-accounts"],
    "/api/analytic-accounts"
  );

  const save = useMutation({
    mutationFn: (a: Partial<AnalyticAccount>) =>
      a.id ? api(`/api/analytic-accounts/${a.id}`, { method: "PUT", body: JSON.stringify(a) })
           : api("/api/analytic-accounts", { method: "POST", body: JSON.stringify(a) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["analytic-accounts"] }); setOpen(false); },
  });

  const remove = useMutation({
    mutationFn: (id: number) => api(`/api/analytic-accounts/${id}`, { method: "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["analytic-accounts"] }),
    onError: (e: any) => alert(e.message),
  });

  return (
    <div>
      <PageHeader
        title={t("pages.analyticAccounts.title")}
        subtitle={t("pages.analyticAccounts.subtitle")}
        action={
          <button
            className="btn-primary"
            onClick={() => {
              setForm({ code: "", name: "", active: true });
              setOpen(true);
            }}
          >
            + {t("common.new")}
          </button>
        }
      />
      {searchBar}
      <div className="card overflow-hidden">
        {isLoading ? <Spinner /> : total === 0 && !emptyMessage ? <EmptyState message="No analytic accounts." /> : filtered.length === 0 ? (
          <EmptyState message={emptyMessage || "No records match your filters."} />
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
              <tr><th className="px-4 py-3">Code</th><th className="px-4 py-3">Name</th><th className="px-4 py-3">Active</th><th></th></tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map((a) => (
                <tr key={a.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-mono">{a.code}</td>
                  <td className="px-4 py-3 font-medium">{a.name}</td>
                  <td className="px-4 py-3">{a.active ? "Yes" : "No"}</td>
                  <td className="px-4 py-3 text-right">
                    <button className="mr-3 text-brand hover:underline" onClick={() => { setForm(a); setOpen(true); }}>Edit</button>
                    <button className="text-red-600 hover:underline" onClick={() => { if (confirm(`Delete ${a.name}?`)) remove.mutate(a.id!); }}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title={form.id ? "Edit" : "New Analytic Account"}>
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save.mutate(form); }}>
          <div><label className="label">Code</label><input className="input" value={form.code || ""} onChange={(e) => setForm({ ...form, code: e.target.value })} /></div>
          <div><label className="label">Name</label><input className="input" required value={form.name || ""} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} /> Active</label>
          <div className="flex justify-end gap-2"><button type="button" className="btn-secondary" onClick={() => setOpen(false)}>Cancel</button>
            <button type="submit" className="btn-primary">Save</button></div>
        </form>
      </Modal>
    </div>
  );
}
