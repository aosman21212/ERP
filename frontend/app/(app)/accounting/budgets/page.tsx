"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Account, Budget } from "@/lib/types";
import { money } from "@/lib/format";
import { EmptyState, Modal, PageHeader, Spinner, StateBadge } from "@/components/ui";
import GroupedTable from "@/components/GroupedTable";
import { useSearchViewList } from "@/hooks/useSearchViewList";
import { budgetsSearchView } from "@/lib/search-view-configs";
import { useT } from "@/lib/i18n/useT";

export default function BudgetsPage() {
  const t = useT();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<Partial<Budget>>({ name: "", dateFrom: "", dateTo: "", lines: [] });

  const { filtered, grouped, searchBar, emptyMessage, isLoading, total } = useSearchViewList<Budget>(
    budgetsSearchView,
    ["budgets"],
    "/api/budgets"
  );
  const { data: accounts } = useQuery({ queryKey: ["accounts"], queryFn: () => api<Account[]>("/api/accounts") });

  const save = useMutation({
    mutationFn: (b: Partial<Budget>) =>
      b.id ? api(`/api/budgets/${b.id}`, { method: "PUT", body: JSON.stringify(b) })
           : api("/api/budgets", { method: "POST", body: JSON.stringify(b) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["budgets"] }); setOpen(false); },
  });

  const confirmBudget = useMutation({
    mutationFn: (id: number) => api(`/api/budgets/${id}/confirm`, { method: "POST" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["budgets"] }),
  });

  const remove = useMutation({
    mutationFn: (id: number) => api(`/api/budgets/${id}`, { method: "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["budgets"] }),
    onError: (e: any) => alert(e.message),
  });

  return (
    <div>
      <PageHeader
        title={t("pages.budgets.title")}
        subtitle={t("pages.budgets.subtitle")}
        action={
          <button
            className="btn-primary"
            onClick={() => {
              setForm({ name: "", dateFrom: new Date().toISOString().slice(0, 10), dateTo: "", lines: [] });
              setOpen(true);
            }}
          >
            + {t("pages.budgets.newBudget")}
          </button>
        }
      />
      {searchBar}
      <div className="card overflow-hidden">
        {isLoading ? <Spinner /> : total === 0 && !emptyMessage ? <EmptyState message="No budgets yet." /> : filtered.length === 0 ? (
          <EmptyState message={emptyMessage || "No records match your filters."} />
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
              <tr><th className="px-4 py-3">Name</th><th className="px-4 py-3">Period</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Planned</th><th></th></tr>
            </thead>
            <GroupedTable
              grouped={grouped}
              colSpan={5}
              renderRow={(b) => (
                <tr key={b.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium">{b.name}</td>
                  <td className="px-4 py-3 text-gray-600">{b.dateFrom} → {b.dateTo}</td>
                  <td className="px-4 py-3"><StateBadge state={b.state || "DRAFT"} /></td>
                  <td className="px-4 py-3 text-right">{money(b.lines?.reduce((s, l) => s + Number(l.plannedAmount), 0) || 0)}</td>
                  <td className="px-4 py-3 text-right space-x-3">
                    {b.state === "DRAFT" && (
                      <>
                        <button className="text-brand hover:underline" onClick={() => { setForm(b); setOpen(true); }}>Edit</button>
                        <button className="text-brand hover:underline" onClick={() => confirmBudget.mutate(b.id!)}>Confirm</button>
                        <button className="text-red-600 hover:underline" onClick={() => { if (window.confirm(`Delete ${b.name}?`)) remove.mutate(b.id!); }}>Delete</button>
                      </>
                    )}
                  </td>
                </tr>
              )}
            />
          </table>
        )}
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title={form.id ? "Edit Budget" : "New Budget"} wide>
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save.mutate(form); }}>
          <div><label className="label">Name</label><input className="input" required value={form.name || ""} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div className="grid grid-cols-2 gap-4">
            <div><label className="label">From</label><input type="date" className="input" required value={form.dateFrom || ""} onChange={(e) => setForm({ ...form, dateFrom: e.target.value })} /></div>
            <div><label className="label">To</label><input type="date" className="input" required value={form.dateTo || ""} onChange={(e) => setForm({ ...form, dateTo: e.target.value })} /></div>
          </div>
          <div><label className="label">Budget line</label>
            <div className="grid grid-cols-2 gap-2">
              <select className="input" onChange={(e) => setForm({ ...form, lines: [{ account: accounts?.find(a => a.id === Number(e.target.value)), plannedAmount: form.lines?.[0]?.plannedAmount || 0 }] })}>
                <option value="">Account...</option>{accounts?.map((a) => <option key={a.id} value={a.id}>{a.code} {a.name}</option>)}
              </select>
              <input className="input" type="number" step="0.01" placeholder="Planned amount" value={form.lines?.[0]?.plannedAmount ?? ""} onChange={(e) => setForm({ ...form, lines: [{ account: form.lines?.[0]?.account, plannedAmount: Number(e.target.value) }] })} />
            </div>
          </div>
          <div className="flex justify-end gap-2"><button type="button" className="btn-secondary" onClick={() => setOpen(false)}>Cancel</button>
            <button type="submit" className="btn-primary">Save</button></div>
        </form>
      </Modal>
    </div>
  );
}
