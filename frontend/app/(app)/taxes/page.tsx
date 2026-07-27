"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Tax } from "@/lib/types";
import { EmptyState, ErrorBox, Modal, PageHeader, Spinner } from "@/components/ui";
import { useSearchViewList } from "@/hooks/useSearchViewList";
import { taxesSearchView } from "@/lib/search-view-configs";
import { useT } from "@/lib/i18n/useT";

const empty: Tax = { id: 0, name: "", rate: 0 };

export default function TaxesPage() {
  const t = useT();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<Tax>(empty);
  const [error, setError] = useState<string | null>(null);

  const { filtered, searchBar, emptyMessage, isLoading, total } = useSearchViewList<Tax>(
    taxesSearchView,
    ["taxes"],
    "/api/taxes"
  );

  const save = useMutation({
    mutationFn: (t: Tax) =>
      t.id
        ? api<Tax>(`/api/taxes/${t.id}`, { method: "PUT", body: JSON.stringify(t) })
        : api<Tax>("/api/taxes", { method: "POST", body: JSON.stringify(t) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["taxes"] });
      setOpen(false);
    },
    onError: (e: any) => setError(e.message),
  });

  const remove = useMutation({
    mutationFn: (id: number) => api(`/api/taxes/${id}`, { method: "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["taxes"] }),
  });

  return (
    <div>
      <PageHeader
        title={t("pages.taxes.title")}
        subtitle={t("pages.taxes.subtitle")}
        action={
          <button
            className="btn-primary"
            onClick={() => {
              setForm(empty);
              setError(null);
              setOpen(true);
            }}
          >
            + New Tax
          </button>
        }
      />

      {searchBar}

      <div className="card overflow-hidden">
        {isLoading ? (
          <Spinner />
        ) : total === 0 && !emptyMessage ? (
          <EmptyState message="No taxes yet." />
        ) : filtered.length === 0 ? (
          <EmptyState message={emptyMessage || "No records match your filters."} />
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3 text-right">Rate (%)</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map((t) => (
                <tr key={t.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium">{t.name}</td>
                  <td className="px-4 py-3 text-right">{Number(t.rate).toFixed(2)}</td>
                  <td className="px-4 py-3 text-right">
                    <button
                      className="mr-3 text-brand hover:underline"
                      onClick={() => {
                        setForm(t);
                        setError(null);
                        setOpen(true);
                      }}
                    >
                      Edit
                    </button>
                    <button
                      className="text-red-600 hover:underline"
                      onClick={() => {
                        if (confirm(`Delete ${t.name}?`)) remove.mutate(t.id);
                      }}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title={form.id ? "Edit Tax" : "New Tax"}>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            save.mutate(form);
          }}
        >
          {error && <ErrorBox message={error} />}
          <div>
            <label className="label">Name</label>
            <input
              className="input"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <div>
            <label className="label">Rate (%)</label>
            <input
              className="input"
              type="number"
              step="0.001"
              value={form.rate}
              onChange={(e) => setForm({ ...form, rate: Number(e.target.value) })}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" className="btn-secondary" onClick={() => setOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={save.isPending}>
              {save.isPending ? "Saving..." : "Save"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
