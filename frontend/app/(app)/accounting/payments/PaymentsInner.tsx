"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Journal, Partner, Payment } from "@/lib/types";
import { money } from "@/lib/format";
import { EmptyState, ErrorBox, Modal, PageHeader, Spinner, StateBadge } from "@/components/ui";
import { HelpLabel, StatusRibbon } from "@/components/OdooForm";
import GroupedTable from "@/components/GroupedTable";
import { useSearchViewList } from "@/hooks/useSearchViewList";
import { paymentsSearchView } from "@/lib/search-view-configs";
import { useT } from "@/lib/i18n/useT";

const today = () => new Date().toISOString().slice(0, 10);

type Form = {
  id?: number;
  paymentType: "INBOUND" | "OUTBOUND";
  partnerId: string;
  amount: number;
  paymentDate: string;
  memo: string;
  journalId: string;
  paymentMethod: string;
  bankAccountLabel: string;
  state: string;
};

function emptyForm(type: "INBOUND" | "OUTBOUND"): Form {
  return {
    paymentType: type,
    partnerId: "",
    amount: 0,
    paymentDate: today(),
    memo: "",
    journalId: "",
    paymentMethod: "Manual Payment",
    bankAccountLabel: "",
    state: "DRAFT",
  };
}

function ribbonState(state: string) {
  if (state === "PAID") return "Paid";
  if (state === "IN_PROCESS") return "In Process";
  return "Draft";
}

export default function PaymentsPage() {
  const t = useT();
  const qc = useQueryClient();
  const searchParams = useSearchParams();
  const typeFilter = (searchParams.get("type") as "INBOUND" | "OUTBOUND" | null) || null;

  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<Form>(emptyForm(typeFilter === "OUTBOUND" ? "OUTBOUND" : "INBOUND"));

  const { filtered, grouped, searchBar, emptyMessage, isLoading, total } = useSearchViewList<Payment>(
    paymentsSearchView,
    ["payments", typeFilter ?? "all"],
    "/api/payments",
    typeFilter ? { type: typeFilter } : {}
  );
  const { data: partners } = useQuery({
    queryKey: ["partners"],
    queryFn: () => api<Partner[]>("/api/partners"),
  });
  const { data: journals } = useQuery({
    queryKey: ["journals"],
    queryFn: () => api<Journal[]>("/api/journals"),
  });
  const { data: bankAccounts } = useQuery({
    queryKey: ["config-bank-accounts"],
    queryFn: () => api<any[]>("/api/config/bank-accounts"),
  });

  const bankJournals = journals?.filter((j) => j.type === "BANK" || j.type === "CASH");
  const partnerOptions = useMemo(() => {
    if (!partners) return [];
    if (form.paymentType === "INBOUND") return partners.filter((p) => p.customer);
    return partners.filter((p) => p.vendor);
  }, [partners, form.paymentType]);

  const headerTitle =
    typeFilter === "OUTBOUND"
      ? t("nav.vendorPayments")
      : typeFilter === "INBOUND"
        ? t("nav.customerPayments")
        : t("pages.payments.title");

  const headerSubtitle =
    typeFilter === "OUTBOUND"
      ? t("pages.payments.subtitleOutbound")
      : typeFilter === "INBOUND"
        ? t("pages.payments.subtitleInbound")
        : t("pages.payments.subtitleAll");

  function openNew() {
    const t = typeFilter || "INBOUND";
    const bank = bankJournals?.find((j) => j.type === "BANK");
    const ba = bankAccounts?.[0];
    setForm({
      ...emptyForm(t),
      journalId: bank?.id?.toString() || "",
      bankAccountLabel: ba
        ? `${ba.accountNumber || ba.name}${ba.active ? " (trusted)" : ""}`
        : "",
    });
    setError(null);
    setOpen(true);
  }

  function loadPayment(p: Payment) {
    setForm({
      id: p.id,
      paymentType: (p.paymentType as "INBOUND" | "OUTBOUND") || "INBOUND",
      partnerId: p.partnerId ? String(p.partnerId) : "",
      amount: Number(p.amount),
      paymentDate: p.paymentDate || today(),
      memo: p.memo || "",
      journalId: p.journalId ? String(p.journalId) : "",
      paymentMethod: p.paymentMethod || "Manual Payment",
      bankAccountLabel: p.bankAccountLabel || "",
      state: p.state || "PAID",
    });
    setError(null);
    setOpen(true);
  }

  function payload(draft: boolean) {
    return {
      partnerId: form.partnerId ? Number(form.partnerId) : null,
      journalId: form.journalId ? Number(form.journalId) : null,
      amount: Number(form.amount),
      paymentDate: form.paymentDate,
      paymentType: form.paymentType,
      memo: form.memo || null,
      paymentMethod: form.paymentMethod,
      bankAccountLabel: form.bankAccountLabel || null,
      draft,
      state: draft ? "DRAFT" : undefined,
    };
  }

  const saveDraft = useMutation({
    mutationFn: () =>
      form.id
        ? api<Payment>(`/api/payments/${form.id}`, {
            method: "PUT",
            body: JSON.stringify(payload(true)),
          })
        : api<Payment>("/api/payments", {
            method: "POST",
            body: JSON.stringify(payload(true)),
          }),
    onSuccess: (p) => {
      qc.invalidateQueries({ queryKey: ["payments"] });
      loadPayment(p);
    },
    onError: (e: any) => setError(e.message),
  });

  const confirmPay = useMutation({
    mutationFn: async () => {
      let payId = form.id;
      if (!payId || form.state === "DRAFT") {
        const saved = await saveDraft.mutateAsync();
        payId = saved.id;
      }
      return api<Payment>(`/api/payments/${payId}/confirm`, { method: "POST" });
    },
    onSuccess: (p) => {
      qc.invalidateQueries({ queryKey: ["payments"] });
      qc.invalidateQueries({ queryKey: ["journal-entries"] });
      qc.invalidateQueries({ queryKey: ["open-items"] });
      loadPayment(p);
    },
    onError: (e: any) => setError(e.message),
  });

  const removePay = useMutation({
    mutationFn: (payId: number) => api(`/api/payments/${payId}`, { method: "DELETE" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["payments"] });
      setOpen(false);
    },
    onError: (e: any) => setError(e.message),
  });

  const readOnly = form.state !== "DRAFT";
  const partnerLabel = form.paymentType === "INBOUND" ? "Customer" : "Vendor";
  const bankLabel =
    form.paymentType === "INBOUND" ? "Company Bank Account" : "Vendor Bank Account";

  return (
    <div>
      <PageHeader
        title={headerTitle}
        subtitle={headerSubtitle}
        action={
          <button className="btn-primary" onClick={openNew}>
            + New
          </button>
        }
      />

      {searchBar}

      <div className="card overflow-hidden">
        {isLoading ? (
          <Spinner />
        ) : total === 0 && !emptyMessage ? (
          <EmptyState message="No payments yet." />
        ) : filtered.length === 0 ? (
          <EmptyState message={emptyMessage || "No records match your filters."} />
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Partner</th>
                <th className="px-4 py-3">Journal</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Amount</th>
              </tr>
            </thead>
            <GroupedTable
              grouped={grouped}
              colSpan={6}
              renderRow={(p) => (
                <tr
                  key={p.id}
                  className="cursor-pointer hover:bg-gray-50"
                  onClick={() => loadPayment(p)}
                >
                  <td className="px-4 py-3 text-gray-600">{p.paymentDate}</td>
                  <td className="px-4 py-3">{p.partnerName || "-"}</td>
                  <td className="px-4 py-3 text-gray-600">{p.journalName}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`badge ${
                        p.paymentType === "INBOUND"
                          ? "bg-green-100 text-green-700"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      {p.paymentType === "INBOUND" ? "Receive" : "Send"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <StateBadge state={p.state || "PAID"} />
                  </td>
                  <td className="px-4 py-3 text-right font-medium">{money(p.amount)}</td>
                </tr>
              )}
            />
          </table>
        )}
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={
          form.paymentType === "OUTBOUND"
            ? form.id
              ? `Vendor Payments / Payment #${form.id}`
              : "Vendor Payments / Draft Payment"
            : form.id
              ? `Customer Payments / Payment #${form.id}`
              : "Customer Payments / Draft Payment"
        }
        wide
      >
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-2">
              {form.state === "DRAFT" && (
                <>
                  <button
                    className="btn-primary"
                    disabled={confirmPay.isPending || !form.amount}
                    onClick={() => confirmPay.mutate()}
                  >
                    {confirmPay.isPending ? "Confirming..." : "Confirm"}
                  </button>
                  <button
                    className="btn-secondary"
                    disabled={saveDraft.isPending}
                    onClick={() => saveDraft.mutate()}
                  >
                    {saveDraft.isPending ? "Saving..." : "Save"}
                  </button>
                  {form.id && (
                    <button
                      className="btn-danger"
                      disabled={removePay.isPending}
                      onClick={() => {
                        if (confirm("Delete this draft payment?")) removePay.mutate(form.id!);
                      }}
                    >
                      {removePay.isPending ? "Deleting..." : "Delete"}
                    </button>
                  )}
                </>
              )}
            </div>
            <StatusRibbon
              steps={["Draft", "In Process", "Paid"]}
              current={ribbonState(form.state)}
            />
          </div>

          {error && <ErrorBox message={error} />}

          <h2 className="text-2xl font-semibold text-gray-900">
            {form.state === "DRAFT" ? "Draft" : form.state === "IN_PROCESS" ? "In Process" : "Paid"}
          </h2>

          <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
            <div className="space-y-4">
              <div>
                <HelpLabel>Payment Type</HelpLabel>
                <div className="flex gap-6 pt-1 text-sm">
                  <label className="flex items-center gap-2">
                    <input
                      type="radio"
                      disabled={readOnly}
                      checked={form.paymentType === "OUTBOUND"}
                      onChange={() => setForm({ ...form, paymentType: "OUTBOUND", partnerId: "" })}
                    />
                    Send
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="radio"
                      disabled={readOnly}
                      checked={form.paymentType === "INBOUND"}
                      onChange={() => setForm({ ...form, paymentType: "INBOUND", partnerId: "" })}
                    />
                    Receive
                  </label>
                </div>
              </div>
              <div>
                <HelpLabel>{partnerLabel}</HelpLabel>
                <select
                  className="input"
                  disabled={readOnly}
                  value={form.partnerId}
                  onChange={(e) => setForm({ ...form, partnerId: e.target.value })}
                >
                  <option value="">—</option>
                  {partnerOptions.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <HelpLabel>Amount</HelpLabel>
                <input
                  className="input"
                  type="number"
                  step="0.01"
                  disabled={readOnly}
                  value={form.amount}
                  onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })}
                />
              </div>
              <div>
                <HelpLabel>Date</HelpLabel>
                <input
                  className="input"
                  type="date"
                  disabled={readOnly}
                  value={form.paymentDate}
                  onChange={(e) => setForm({ ...form, paymentDate: e.target.value })}
                />
              </div>
              <div>
                <HelpLabel>Memo</HelpLabel>
                <input
                  className="input"
                  disabled={readOnly}
                  value={form.memo}
                  onChange={(e) => setForm({ ...form, memo: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <HelpLabel>Journal</HelpLabel>
                <select
                  className="input"
                  disabled={readOnly}
                  value={form.journalId}
                  onChange={(e) => setForm({ ...form, journalId: e.target.value })}
                >
                  <option value="">Bank (default)</option>
                  {(bankJournals || []).map((j) => (
                    <option key={j.id} value={j.id}>
                      {j.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <HelpLabel>Payment Method</HelpLabel>
                <select
                  className="input"
                  disabled={readOnly}
                  value={form.paymentMethod}
                  onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}
                >
                  <option>Manual Payment</option>
                  <option>Batch Deposit</option>
                  <option>Checks</option>
                </select>
              </div>
              <div>
                <HelpLabel>{bankLabel}</HelpLabel>
                <select
                  className="input"
                  disabled={readOnly}
                  value={form.bankAccountLabel}
                  onChange={(e) => setForm({ ...form, bankAccountLabel: e.target.value })}
                >
                  <option value="">—</option>
                  {(bankAccounts || []).map((b) => {
                    const label = `${b.accountNumber || b.name}${b.active ? " (trusted)" : ""}`;
                    return (
                      <option key={b.id} value={label}>
                        {label}
                      </option>
                    );
                  })}
                </select>
              </div>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}
