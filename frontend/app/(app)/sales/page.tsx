"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { SaleOrder } from "@/lib/types";
import { money } from "@/lib/format";
import {
  EmptyState,
  Modal,
  PageHeader,
  Spinner,
  StateBadge,
} from "@/components/ui";
import SaleOrderForm from "@/components/SaleOrderForm";
import GroupedTable from "@/components/GroupedTable";
import { useSearchViewList } from "@/hooks/useSearchViewList";
import { saleOrdersSearchView } from "@/lib/search-view-configs";
import { useT } from "@/lib/i18n/useT";

export default function SaleOrdersPage() {
  const t = useT();
  const qc = useQueryClient();
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<SaleOrder | null>(null);
  const [detail, setDetail] = useState<SaleOrder | null>(null);

  const { filtered, grouped, searchBar, emptyMessage, isLoading, total } = useSearchViewList<SaleOrder>(
    saleOrdersSearchView,
    ["sale-orders"],
    "/api/sale-orders"
  );

  const confirmOrder = useMutation({
    mutationFn: (id: number) => api<SaleOrder>(`/api/sale-orders/${id}/confirm`, { method: "POST" }),
    onSuccess: (o) => {
      qc.invalidateQueries({ queryKey: ["sale-orders"] });
      setDetail(o);
    },
  });

  const cancelOrder = useMutation({
    mutationFn: (id: number) => api<SaleOrder>(`/api/sale-orders/${id}/cancel`, { method: "POST" }),
    onSuccess: (o) => {
      qc.invalidateQueries({ queryKey: ["sale-orders"] });
      setDetail(o);
    },
  });

  const remove = useMutation({
    mutationFn: (id: number) => api(`/api/sale-orders/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["sale-orders"] });
      setDetail(null);
    },
  });

  const createInvoice = useMutation({
    mutationFn: (id: number) => api(`/api/sale-orders/${id}/invoice`, { method: "POST" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["sale-orders"] });
      qc.invalidateQueries({ queryKey: ["customer-invoices"] });
      setDetail(null);
      router.push("/sales/invoices");
    },
  });

  return (
    <div>
      <PageHeader
        title={t("pages.sales.title")}
        subtitle={t("pages.sales.subtitle")}
        action={
          <button className="btn-primary" onClick={() => setCreating(true)}>
            + {t("pages.sales.newOrder")}
          </button>
        }
      />

      {searchBar}

      <div className="card overflow-hidden">
        {isLoading ? (
          <Spinner />
        ) : total === 0 && !emptyMessage ? (
          <EmptyState message="No sale orders yet." />
        ) : filtered.length === 0 ? (
          <EmptyState message={emptyMessage || "No records match your filters."} />
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
              <tr>
                <th className="px-4 py-3">Number</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Salesperson</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Total</th>
              </tr>
            </thead>
            <GroupedTable
              grouped={grouped}
              colSpan={6}
              renderRow={(o) => (
                <tr
                  key={o.id}
                  className="cursor-pointer hover:bg-gray-50"
                  onClick={() => setDetail(o)}
                >
                  <td className="px-4 py-3 font-medium text-brand">{o.name}</td>
                  <td className="px-4 py-3">{o.partnerName}</td>
                  <td className="px-4 py-3 text-gray-600">{o.orderDate}</td>
                  <td className="px-4 py-3 text-gray-600">{o.salesperson || "—"}</td>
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

      <SaleOrderForm
        open={creating}
        onClose={() => setCreating(false)}
        onSaved={(o) => setDetail(o)}
      />

      <SaleOrderForm
        open={!!editing}
        onClose={() => setEditing(null)}
        initial={editing}
        onSaved={(o) => setDetail(o)}
      />

      <Modal open={!!detail} onClose={() => setDetail(null)} title={detail?.name || "Order"} wide>
        {detail && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm text-gray-500">Customer</div>
                <div className="font-medium">{detail.partnerName}</div>
                {detail.salesperson && (
                  <div className="mt-1 text-sm text-gray-500">Salesperson: {detail.salesperson}</div>
                )}
              </div>
              <StateBadge state={detail.state} />
            </div>

            <div className="flex gap-4 border-b text-sm text-gray-500">
              <span className="border-b-2 border-brand pb-2 font-medium text-brand">Order Lines</span>
              <span className="pb-2">
                Optional ({detail.optionalLines?.length || 0})
              </span>
            </div>

            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-3 py-2">Product</th>
                  <th className="px-3 py-2">UoM</th>
                  <th className="px-3 py-2 text-right">Qty</th>
                  <th className="px-3 py-2 text-right">Price</th>
                  <th className="px-3 py-2 text-right">Disc.%</th>
                  <th className="px-3 py-2 text-right">Subtotal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {detail.lines.map((l, i) => (
                  <tr key={i}>
                    <td className="px-3 py-2">{l.productName || l.description}</td>
                    <td className="px-3 py-2">{l.uomName || "—"}</td>
                    <td className="px-3 py-2 text-right">{Number(l.quantity)}</td>
                    <td className="px-3 py-2 text-right">{money(l.unitPrice)}</td>
                    <td className="px-3 py-2 text-right">{Number(l.discount || 0)}</td>
                    <td className="px-3 py-2 text-right">{money(l.subtotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {(detail.optionalLines?.length || 0) > 0 && (
              <>
                <h3 className="text-sm font-medium text-gray-700">Optional Products</h3>
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
                    <tr>
                      <th className="px-3 py-2">Product</th>
                      <th className="px-3 py-2 text-right">Qty</th>
                      <th className="px-3 py-2 text-right">Price</th>
                      <th className="px-3 py-2 text-right">Disc.%</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {detail.optionalLines!.map((l, i) => (
                      <tr key={i}>
                        <td className="px-3 py-2">{l.productName || l.description}</td>
                        <td className="px-3 py-2 text-right">{Number(l.quantity)}</td>
                        <td className="px-3 py-2 text-right">{money(l.unitPrice)}</td>
                        <td className="px-3 py-2 text-right">{Number(l.discount || 0)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </>
            )}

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
                <>
                  <button
                    className="btn-secondary"
                    onClick={() => {
                      setEditing(detail);
                      setDetail(null);
                    }}
                  >
                    View / Other Info
                  </button>
                  <button
                    className="btn-primary"
                    onClick={() => createInvoice.mutate(detail.id)}
                    disabled={createInvoice.isPending}
                  >
                    Create Invoice
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
