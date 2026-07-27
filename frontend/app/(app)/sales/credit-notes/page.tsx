"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { downloadBlob } from "@/lib/download";
import { CustomerInvoice } from "@/lib/types";
import { money } from "@/lib/format";
import { EmptyState, ErrorBox, Modal, PageHeader, Spinner, StateBadge } from "@/components/ui";
import { StatusRibbon } from "@/components/OdooForm";
import GroupedTable from "@/components/GroupedTable";
import { useSearchViewList } from "@/hooks/useSearchViewList";
import { useT } from "@/lib/i18n/useT";
import { customerInvoicesSearchView } from "@/lib/search-view-configs";

function ribbonLabel(state: string) {
  if (state === "PAID") return "Refunded";
  if (state === "POSTED") return "Posted";
  if (state === "CANCELLED") return "Cancelled";
  return "Draft";
}

export default function CreditNotesPage() {
  const t = useT();
  const qc = useQueryClient();
  const router = useRouter();
  const [detail, setDetail] = useState<CustomerInvoice | null>(null);
  const [error, setError] = useState<string | null>(null);

  const { filtered, grouped, searchBar, emptyMessage, isLoading, total } = useSearchViewList<CustomerInvoice>(
    customerInvoicesSearchView,
    ["credit-notes"],
    "/api/customer-invoices",
    { documentType: "CREDIT_NOTE" }
  );

  const confirmCn = useMutation({
    mutationFn: (id: number) =>
      api<CustomerInvoice>(`/api/customer-invoices/${id}/confirm`, { method: "POST" }),
    onSuccess: (cn) => {
      qc.invalidateQueries({ queryKey: ["credit-notes"] });
      qc.invalidateQueries({ queryKey: ["journal-entries"] });
      qc.invalidateQueries({ queryKey: ["journal-items"] });
      setDetail(cn);
      setError(null);
    },
    onError: (e: any) => setError(e.message),
  });

  const refund = useMutation({
    mutationFn: (id: number) =>
      api<CustomerInvoice>(`/api/customer-invoices/${id}/refund`, { method: "POST" }),
    onSuccess: (cn) => {
      qc.invalidateQueries({ queryKey: ["credit-notes"] });
      qc.invalidateQueries({ queryKey: ["payments"] });
      qc.invalidateQueries({ queryKey: ["journal-entries"] });
      qc.invalidateQueries({ queryKey: ["journal-items"] });
      setDetail(cn);
      setError(null);
    },
    onError: (e: any) => setError(e.message),
  });

  const cancelCn = useMutation({
    mutationFn: (id: number) =>
      api<CustomerInvoice>(`/api/customer-invoices/${id}/cancel`, { method: "POST" }),
    onSuccess: (cn) => {
      qc.invalidateQueries({ queryKey: ["credit-notes"] });
      qc.invalidateQueries({ queryKey: ["journal-entries"] });
      setDetail(cn);
    },
    onError: (e: any) => setError(e.message),
  });

  const remove = useMutation({
    mutationFn: (id: number) => api(`/api/customer-invoices/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["credit-notes"] });
      setDetail(null);
    },
    onError: (e: any) => setError(e.message),
  });

  return (
    <div>
      <PageHeader
        title={t("pages.salesCreditNotes.title")}
        subtitle={t("pages.salesCreditNotes.subtitle")}
        action={
          <button className="btn-secondary" onClick={() => router.push("/sales/invoices")}>
            From Invoice…
          </button>
        }
      />

      {searchBar}

      <div className="card overflow-hidden">
        {isLoading ? (
          <Spinner />
        ) : total === 0 && !emptyMessage ? (
          <EmptyState message="No credit notes yet. Open a posted invoice and click Credit Note." />
        ) : filtered.length === 0 ? (
          <EmptyState message={emptyMessage || "No records match your filters."} />
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
              <tr>
                <th className="px-4 py-3">Number</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Reverses</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Total</th>
              </tr>
            </thead>
            <GroupedTable
              grouped={grouped}
              colSpan={6}
              renderRow={(cn) => (
                <tr
                  key={cn.id}
                  className="cursor-pointer hover:bg-gray-50"
                  onClick={() => {
                    setError(null);
                    setDetail(cn);
                  }}
                >
                  <td className="px-4 py-3 font-medium text-brand">{cn.name}</td>
                  <td className="px-4 py-3">{cn.partnerName}</td>
                  <td className="px-4 py-3 text-gray-600">{cn.invoiceDate}</td>
                  <td className="px-4 py-3 text-gray-600">{cn.reversedInvoiceName || "—"}</td>
                  <td className="px-4 py-3">
                    <StateBadge state={cn.state === "PAID" ? "REFUNDED" : cn.state} />
                  </td>
                  <td className="px-4 py-3 text-right font-medium">{money(cn.amountTotal)}</td>
                </tr>
              )}
            />
          </table>
        )}
      </div>

      <Modal
        open={!!detail}
        onClose={() => setDetail(null)}
        title={detail ? `Credit Notes / ${detail.name}` : "Credit Note"}
        wide
      >
        {detail && (
          <div className="space-y-5">
            {error && <ErrorBox message={error} />}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                {detail.state === "DRAFT" && (
                  <button
                    className="btn-primary"
                    disabled={confirmCn.isPending}
                    onClick={() => confirmCn.mutate(detail.id)}
                  >
                    {confirmCn.isPending ? "Confirming..." : "Confirm"}
                  </button>
                )}
                {detail.state === "POSTED" && (
                  <button
                    className="btn-primary"
                    disabled={refund.isPending}
                    onClick={() => {
                      if (confirm(`Register refund of ${money(detail.amountTotal)} to ${detail.partnerName}?`)) {
                        refund.mutate(detail.id);
                      }
                    }}
                  >
                    {refund.isPending ? "Refunding..." : "Register Refund"}
                  </button>
                )}
                <button
                  className="btn-secondary"
                  onClick={() =>
                    downloadBlob(`/api/customer-invoices/${detail.id}/pdf`, `${detail.name || "credit-note"}.pdf`)
                  }
                >
                  Download PDF
                </button>
                {(detail.state === "DRAFT" || detail.state === "POSTED") && (
                  <button
                    className="btn-danger"
                    disabled={cancelCn.isPending}
                    onClick={() => {
                      if (confirm("Cancel this credit note?")) cancelCn.mutate(detail.id);
                    }}
                  >
                    Cancel
                  </button>
                )}
                {(detail.state === "DRAFT" || detail.state === "CANCELLED") && (
                  <button
                    className="btn-secondary text-red-600"
                    onClick={() => {
                      if (confirm(`Delete ${detail.name}?`)) remove.mutate(detail.id);
                    }}
                  >
                    Delete
                  </button>
                )}
              </div>
              <StatusRibbon
                steps={["Draft", "Posted", "Paid"]}
                current={
                  detail.state === "CANCELLED"
                    ? "Draft"
                    : detail.state === "PAID"
                      ? "Paid"
                      : detail.state === "POSTED"
                        ? "Posted"
                        : "Draft"
                }
              />
            </div>

            <div className="grid grid-cols-2 gap-4 text-sm md:grid-cols-4">
              <div>
                <div className="text-xs text-gray-500">Customer</div>
                <div className="font-medium">{detail.partnerName}</div>
              </div>
              <div>
                <div className="text-xs text-gray-500">Date</div>
                <div className="font-medium">{detail.invoiceDate}</div>
              </div>
              <div>
                <div className="text-xs text-gray-500">Reverses</div>
                <div className="font-medium">{detail.reversedInvoiceName || "—"}</div>
              </div>
              <div>
                <div className="text-xs text-gray-500">Total</div>
                <div className="font-medium">{money(detail.amountTotal)}</div>
              </div>
            </div>

            {detail.narration && (
              <p className="rounded-md bg-gray-50 px-3 py-2 text-sm text-gray-600">{detail.narration}</p>
            )}

            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-3 py-2">Product</th>
                  <th className="px-3 py-2 text-right">Qty</th>
                  <th className="px-3 py-2 text-right">Price</th>
                  <th className="px-3 py-2 text-right">Tax</th>
                  <th className="px-3 py-2 text-right">Subtotal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {(detail.lines || []).map((l, i) => (
                  <tr key={l.id || i}>
                    <td className="px-3 py-2">{l.description || l.productName || "—"}</td>
                    <td className="px-3 py-2 text-right">{l.quantity}</td>
                    <td className="px-3 py-2 text-right">{money(l.unitPrice)}</td>
                    <td className="px-3 py-2 text-right">{l.taxRate != null ? `${l.taxRate}%` : "—"}</td>
                    <td className="px-3 py-2 text-right">{money(l.subtotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="flex justify-end gap-8 text-sm">
              <div>
                Untaxed: <strong>{money(detail.amountUntaxed)}</strong>
              </div>
              <div>
                Tax: <strong>{money(detail.amountTax)}</strong>
              </div>
              <div>
                Total: <strong>{money(detail.amountTotal)}</strong>
              </div>
            </div>

            {detail.state === "PAID" && (
              <div className="rounded-md border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-800">
                Fully refunded to customer.
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
