"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { PurchaseOrder } from "@/lib/types";
import { money } from "@/lib/format";
import { EmptyState, Modal, PageHeader, Spinner, StateBadge } from "@/components/ui";
import OrderFormModal from "@/components/OrderFormModal";
import GroupedTable from "@/components/GroupedTable";
import { useSearchViewList } from "@/hooks/useSearchViewList";
import { purchaseOrdersSearchView } from "@/lib/search-view-configs";
import { useT } from "@/lib/i18n/useT";

export default function PurchaseOrdersPage() {
  const t = useT();
  const qc = useQueryClient();
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<PurchaseOrder | null>(null);
  const [detail, setDetail] = useState<PurchaseOrder | null>(null);

  const { filtered, grouped, searchBar, emptyMessage, isLoading, total } = useSearchViewList<PurchaseOrder>(
    purchaseOrdersSearchView,
    ["purchase-orders"],
    "/api/purchase-orders"
  );

  const confirmOrder = useMutation({
    mutationFn: (id: number) =>
      api<PurchaseOrder>(`/api/purchase-orders/${id}/confirm`, { method: "POST" }),
    onSuccess: (o) => {
      qc.invalidateQueries({ queryKey: ["purchase-orders"] });
      setDetail(o);
    },
  });

  const cancelOrder = useMutation({
    mutationFn: (id: number) =>
      api<PurchaseOrder>(`/api/purchase-orders/${id}/cancel`, { method: "POST" }),
    onSuccess: (o) => {
      qc.invalidateQueries({ queryKey: ["purchase-orders"] });
      setDetail(o);
    },
  });

  const remove = useMutation({
    mutationFn: (id: number) => api(`/api/purchase-orders/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["purchase-orders"] });
      setDetail(null);
    },
  });

  const createBill = useMutation({
    mutationFn: (id: number) => api(`/api/purchase-orders/${id}/bill`, { method: "POST" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["purchase-orders"] });
      qc.invalidateQueries({ queryKey: ["vendor-bills"] });
      setDetail(null);
      router.push("/purchase/bills");
    },
  });

  return (
    <div>
      <PageHeader
        title={t("pages.purchase.title")}
        subtitle={t("pages.purchase.subtitle")}
        action={
          <button className="btn-primary" onClick={() => setCreating(true)}>
            + {t("pages.purchase.newOrder")}
          </button>
        }
      />

      {searchBar}

      <div className="card overflow-hidden">
        {isLoading ? (
          <Spinner />
        ) : total === 0 && !emptyMessage ? (
          <EmptyState message="No purchase orders yet." />
        ) : filtered.length === 0 ? (
          <EmptyState message={emptyMessage || "No records match your filters."} />
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
              <tr>
                <th className="px-4 py-3">Number</th>
                <th className="px-4 py-3">Vendor</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Total</th>
              </tr>
            </thead>
            <GroupedTable
              grouped={grouped}
              colSpan={5}
              renderRow={(o) => (
                <tr
                  key={o.id}
                  className="cursor-pointer hover:bg-gray-50"
                  onClick={() => setDetail(o)}
                >
                  <td className="px-4 py-3 font-medium text-brand">{o.name}</td>
                  <td className="px-4 py-3">{o.partnerName}</td>
                  <td className="px-4 py-3 text-gray-600">{o.orderDate}</td>
                  <td className="px-4 py-3">
                    <StateBadge state={o.state} />
                  </td>
                  <td className="px-4 py-3 text-right font-medium">{money(o.amountTotal)}</td>
                </tr>
              )}
            />
          </table>
        )}
      </div>

      <OrderFormModal
        open={creating}
        onClose={() => setCreating(false)}
        title={t("pages.purchase.newOrder")}
        partnerType="vendor"
        priceField="costPrice"
        endpoint="/api/purchase-orders"
        invalidateKey="purchase-orders"
      />

      <OrderFormModal
        open={!!editing}
        onClose={() => setEditing(null)}
        title={`Edit ${editing?.name || "Order"}`}
        partnerType="vendor"
        priceField="costPrice"
        endpoint="/api/purchase-orders"
        invalidateKey="purchase-orders"
        initial={
          editing
            ? { id: editing.id, partnerId: editing.partnerId, lines: editing.lines }
            : null
        }
        onSaved={(o) => setDetail(o)}
      />

      <Modal open={!!detail} onClose={() => setDetail(null)} title={detail?.name || "Order"} wide>
        {detail && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm text-gray-500">Vendor</div>
                <div className="font-medium">{detail.partnerName}</div>
              </div>
              <StateBadge state={detail.state} />
            </div>

            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-3 py-2">Product</th>
                  <th className="px-3 py-2 text-right">Qty</th>
                  <th className="px-3 py-2 text-right">Price</th>
                  <th className="px-3 py-2 text-right">Subtotal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {detail.lines.map((l, i) => (
                  <tr key={i}>
                    <td className="px-3 py-2">{l.productName || l.description}</td>
                    <td className="px-3 py-2 text-right">{Number(l.quantity)}</td>
                    <td className="px-3 py-2 text-right">{money(l.unitPrice)}</td>
                    <td className="px-3 py-2 text-right">{money(l.subtotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="flex justify-end">
              <div className="w-64 space-y-1 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-500">Untaxed</span>
                  <span>{money(detail.amountUntaxed)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Tax</span>
                  <span>{money(detail.amountTax)}</span>
                </div>
                <div className="flex justify-between border-t pt-1 font-semibold">
                  <span>Total</span>
                  <span>{money(detail.amountTotal)}</span>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t pt-4">
              {detail.state === "DRAFT" && (
                <>
                  <button
                    className="btn-danger"
                    onClick={() => {
                      if (window.confirm(`Delete ${detail.name}?`)) remove.mutate(detail.id);
                    }}
                    disabled={remove.isPending}
                  >
                    Delete
                  </button>
                  <button
                    className="btn-secondary"
                    onClick={() => {
                      setEditing(detail);
                      setDetail(null);
                    }}
                  >
                    Edit
                  </button>
                  <button
                    className="btn-secondary"
                    onClick={() => cancelOrder.mutate(detail.id)}
                    disabled={cancelOrder.isPending}
                  >
                    Cancel Order
                  </button>
                  <button
                    className="btn-primary"
                    onClick={() => confirmOrder.mutate(detail.id)}
                    disabled={confirmOrder.isPending}
                  >
                    Confirm
                  </button>
                </>
              )}
              {detail.state === "CANCELLED" && (
                <button
                  className="btn-danger"
                  onClick={() => {
                    if (window.confirm(`Delete ${detail.name}?`)) remove.mutate(detail.id);
                  }}
                  disabled={remove.isPending}
                >
                  Delete
                </button>
              )}
              {(detail.state === "CONFIRMED" || detail.state === "DONE") && (
                <button
                  className="btn-primary"
                  onClick={() => createBill.mutate(detail.id)}
                  disabled={createBill.isPending}
                >
                  Create Bill
                </button>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
