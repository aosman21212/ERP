"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { EmptyState, Spinner } from "@/components/ui";
import { TranslatedPageHeader } from "@/components/TranslatedPageHeader";
import { useSearchViewList } from "@/hooks/useSearchViewList";
import { inventorySearchView } from "@/lib/search-view-configs";

interface Product {
  id: number;
  name: string;
  sku?: string;
  qtyOnHand: number;
  costPrice: number;
  storable: boolean;
}

export default function InventoryPage() {
  const qc = useQueryClient();
  const { filtered, searchBar, emptyMessage, isLoading, total } = useSearchViewList<Product>(
    inventorySearchView,
    ["inventory"],
    "/api/inventory/products"
  );

  const updateQty = useMutation({
    mutationFn: ({ id, qty }: { id: number; qty: number }) =>
      api(`/api/inventory/products/${id}/qty`, {
        method: "PUT",
        body: JSON.stringify({ qtyOnHand: qty }),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["inventory"] }),
  });

  return (
    <div>
      <TranslatedPageHeader titleKey="pages.inventory.title" subtitleKey="pages.inventory.subtitle" />
      {searchBar}
      <div className="card overflow-hidden">
        {isLoading ? (
          <Spinner />
        ) : total === 0 && !emptyMessage ? (
          <EmptyState message="No inventory products yet." />
        ) : filtered.length === 0 ? (
          <EmptyState message={emptyMessage || "No records match your filters."} />
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
              <tr>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">SKU</th>
                <th className="px-4 py-3 text-right">Qty on Hand</th>
                <th className="px-4 py-3 text-right">Cost</th>
                <th className="px-4 py-3">Storable</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3 font-medium">{p.name}</td>
                  <td className="px-4 py-3 font-mono text-xs">{p.sku || "—"}</td>
                  <td className="px-4 py-3 text-right">
                    <input
                      type="number"
                      step="0.001"
                      className="input w-24 text-right"
                      defaultValue={p.qtyOnHand}
                      onBlur={(e) => {
                        const qty = Number(e.target.value);
                        if (qty !== p.qtyOnHand) updateQty.mutate({ id: p.id, qty });
                      }}
                    />
                  </td>
                  <td className="px-4 py-3 text-right">{p.costPrice}</td>
                  <td className="px-4 py-3">{p.storable ? "Yes" : "No"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
