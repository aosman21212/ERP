"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Product, Tax, Uom } from "@/lib/types";
import { money } from "@/lib/format";
import { EmptyState, ErrorBox, Modal, PageHeader, Spinner } from "@/components/ui";
import GroupedTable from "@/components/GroupedTable";
import { useSearchViewList } from "@/hooks/useSearchViewList";
import { productsSearchView } from "@/lib/search-view-configs";
import { useT } from "@/lib/i18n/useT";

const empty: Product = {
  id: 0,
  name: "",
  sku: "",
  salePrice: 0,
  costPrice: 0,
  uomId: undefined,
  taxId: undefined,
};

export default function ProductsPage() {
  const t = useT();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<Product>(empty);
  const [error, setError] = useState<string | null>(null);

  const { filtered, grouped, searchBar, emptyMessage, isLoading, total } = useSearchViewList<Product>(
    productsSearchView,
    ["products"],
    "/api/products"
  );
  const { data: uoms } = useQuery({ queryKey: ["uom"], queryFn: () => api<Uom[]>("/api/uom") });
  const { data: taxes } = useQuery({ queryKey: ["taxes"], queryFn: () => api<Tax[]>("/api/taxes") });

  const save = useMutation({
    mutationFn: (p: Product) =>
      p.id
        ? api<Product>(`/api/products/${p.id}`, { method: "PUT", body: JSON.stringify(p) })
        : api<Product>("/api/products", { method: "POST", body: JSON.stringify(p) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["products"] });
      setOpen(false);
    },
    onError: (e: any) => setError(e.message),
  });

  const remove = useMutation({
    mutationFn: (id: number) => api(`/api/products/${id}`, { method: "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["products"] }),
  });

  function openNew() {
    setForm(empty);
    setError(null);
    setOpen(true);
  }
  function openEdit(p: Product) {
    setForm(p);
    setError(null);
    setOpen(true);
  }

  return (
    <div>
      <PageHeader
        title={t("pages.products.title")}
        subtitle={t("pages.products.subtitle")}
        action={
          <button className="btn-primary" onClick={openNew}>
            + New Product
          </button>
        }
      />

      {searchBar}

      <div className="card overflow-hidden">
        {isLoading ? (
          <Spinner />
        ) : total === 0 && !emptyMessage ? (
          <EmptyState message="No products yet." />
        ) : filtered.length === 0 ? (
          <EmptyState message={emptyMessage || "No records match your filters."} />
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">SKU</th>
                <th className="px-4 py-3 text-right">Sale Price</th>
                <th className="px-4 py-3 text-right">Cost</th>
                <th className="px-4 py-3">Tax</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <GroupedTable
              grouped={grouped}
              colSpan={6}
              renderRow={(p) => (
                <tr key={p.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium">{p.name}</td>
                  <td className="px-4 py-3 text-gray-600">{p.sku}</td>
                  <td className="px-4 py-3 text-right">{money(p.salePrice)}</td>
                  <td className="px-4 py-3 text-right">{money(p.costPrice)}</td>
                  <td className="px-4 py-3 text-gray-600">{p.taxName || "-"}</td>
                  <td className="px-4 py-3 text-right">
                    <button className="mr-3 text-brand hover:underline" onClick={() => openEdit(p)}>
                      Edit
                    </button>
                    <button
                      className="text-red-600 hover:underline"
                      onClick={() => {
                        if (confirm(`Delete ${p.name}?`)) remove.mutate(p.id);
                      }}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              )}
            />
          </table>
        )}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title={form.id ? "Edit Product" : "New Product"}>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            save.mutate(form);
          }}
        >
          {error && <ErrorBox message={error} />}
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="label">Name</label>
              <input
                className="input"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div>
              <label className="label">SKU</label>
              <input
                className="input"
                value={form.sku || ""}
                onChange={(e) => setForm({ ...form, sku: e.target.value })}
              />
            </div>
            <div>
              <label className="label">Unit of Measure</label>
              <select
                className="input"
                value={form.uomId ?? ""}
                onChange={(e) =>
                  setForm({ ...form, uomId: e.target.value ? Number(e.target.value) : undefined })
                }
              >
                <option value="">-</option>
                {uoms?.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Sale Price</label>
              <input
                className="input"
                type="number"
                step="0.01"
                value={form.salePrice}
                onChange={(e) => setForm({ ...form, salePrice: Number(e.target.value) })}
              />
            </div>
            <div>
              <label className="label">Cost Price</label>
              <input
                className="input"
                type="number"
                step="0.01"
                value={form.costPrice}
                onChange={(e) => setForm({ ...form, costPrice: Number(e.target.value) })}
              />
            </div>
            <div className="col-span-2">
              <label className="label">Tax</label>
              <select
                className="input"
                value={form.taxId ?? ""}
                onChange={(e) =>
                  setForm({ ...form, taxId: e.target.value ? Number(e.target.value) : undefined })
                }
              >
                <option value="">No Tax</option>
                {taxes?.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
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
