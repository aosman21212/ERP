"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Uom } from "@/lib/types";
import { EmptyState, ErrorBox, Modal, PageHeader, Spinner } from "@/components/ui";
import { useSearchViewList } from "@/hooks/useSearchViewList";
import { uomSearchView } from "@/lib/search-view-configs";
import { useT } from "@/lib/i18n/useT";

const empty: Uom = { id: 0, name: "", code: "" };

export default function UomPage() {
  const t = useT();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<Uom>(empty);
  const [error, setError] = useState<string | null>(null);

  const { filtered, searchBar, emptyMessage, isLoading, total } = useSearchViewList<Uom>(
    uomSearchView,
    ["uom"],
    "/api/uom"
  );

  const save = useMutation({
    mutationFn: (u: Uom) =>
      u.id
        ? api<Uom>(`/api/uom/${u.id}`, { method: "PUT", body: JSON.stringify(u) })
        : api<Uom>("/api/uom", { method: "POST", body: JSON.stringify(u) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["uom"] });
      setOpen(false);
    },
    onError: (e: any) => setError(e.message),
  });

  const remove = useMutation({
    mutationFn: (id: number) => api(`/api/uom/${id}`, { method: "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["uom"] }),
    onError: (e: any) => alert(e.message),
  });

  return (
    <div>
      <PageHeader
        title={t("pages.uom.title")}
        subtitle={t("pages.uom.subtitle")}
        action={
          <button
            className="btn-primary"
            onClick={() => {
              setForm(empty);
              setError(null);
              setOpen(true);
            }}
          >
            + New UoM
          </button>
        }
      />

      {searchBar}

      <div className="card overflow-hidden">
        {isLoading ? (
          <Spinner />
        ) : total === 0 && !emptyMessage ? (
          <EmptyState message="No units of measure yet." />
        ) : filtered.length === 0 ? (
          <EmptyState message={emptyMessage || "No records match your filters."} />
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map((u) => (
                <tr key={u.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-mono">{u.code}</td>
                  <td className="px-4 py-3 font-medium">{u.name}</td>
                  <td className="px-4 py-3 text-right">
                    <button
                      className="mr-3 text-brand hover:underline"
                      onClick={() => {
                        setForm(u);
                        setError(null);
                        setOpen(true);
                      }}
                    >
                      Edit
                    </button>
                    <button
                      className="text-red-600 hover:underline"
                      onClick={() => {
                        if (confirm(`Delete ${u.name}?`)) remove.mutate(u.id);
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

      <Modal open={open} onClose={() => setOpen(false)} title={form.id ? "Edit UoM" : "New UoM"}>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            save.mutate(form);
          }}
        >
          {error && <ErrorBox message={error} />}
          <div>
            <label className="label">Code</label>
            <input
              className="input"
              required
              value={form.code || ""}
              onChange={(e) => setForm({ ...form, code: e.target.value })}
            />
          </div>
          <div>
            <label className="label">Name</label>
            <input
              className="input"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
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
