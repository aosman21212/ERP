"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import {
  Account,
  CustomerInvoice,
  JournalEntry,
  Partner,
  Product,
  Tax,
} from "@/lib/types";
import { money } from "@/lib/format";
import { EmptyState, ErrorBox, Modal, PageHeader, Spinner, StateBadge } from "@/components/ui";
import { HelpLabel, StatusRibbon } from "@/components/OdooForm";
import GroupedTable from "@/components/GroupedTable";
import { useSearchViewList } from "@/hooks/useSearchViewList";
import { customerInvoicesSearchView } from "@/lib/search-view-configs";
import { InvoicingOnboardingBanner } from "@/components/OnboardingBanner";
import { useT } from "@/lib/i18n/useT";
import { downloadBlob } from "@/lib/download";

type LineForm = {
  key: string;
  productId: string;
  accountId: string;
  description: string;
  quantity: number;
  unitPrice: number;
  taxId: string;
};

const today = () => new Date().toISOString().slice(0, 10);
const uid = () => Math.random().toString(36).slice(2);

function emptyLine(defaultAccountId = ""): LineForm {
  return {
    key: uid(),
    productId: "",
    accountId: defaultAccountId,
    description: "",
    quantity: 1,
    unitPrice: 0,
    taxId: "",
  };
}

export default function CustomerInvoicesPage() {
  const t = useT();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"lines" | "journal" | "other">("lines");
  const [error, setError] = useState<string | null>(null);
  const [id, setId] = useState<number | null>(null);
  const [name, setName] = useState("Draft");
  const [state, setState] = useState("DRAFT");
  const [partnerId, setPartnerId] = useState("");
  const [invoiceDate, setInvoiceDate] = useState(today());
  const [dueDate, setDueDate] = useState("");
  const [narration, setNarration] = useState("");
  const [other, setOther] = useState({
    customerReference: "",
    salesperson: "",
    salesTeam: "Sales",
    recipientBank: "",
    paymentReference: "Standard communication",
    deliveryDate: "",
    campaign: "",
    medium: "",
    source: "",
    companyName: "YourCompany",
    incoterm: "",
    incotermLocation: "",
    fiscalPositionId: "",
    inalterabilityHash: "",
    paymentMethod: "",
    autoPost: "No",
    reviewed: false,
  });
  const [journalEntryId, setJournalEntryId] = useState<number | undefined>();
  const [zatcaQrBase64, setZatcaQrBase64] = useState<string | undefined>();
  const [lines, setLines] = useState<LineForm[]>([emptyLine()]);
  const [totals, setTotals] = useState({ untaxed: 0, tax: 0, total: 0 });

  const { filtered, grouped, searchBar, emptyMessage, isLoading, total } = useSearchViewList<CustomerInvoice>(
    customerInvoicesSearchView,
    ["customer-invoices", "INVOICE"],
    "/api/customer-invoices",
    { documentType: "INVOICE" }
  );

  const { data: partners } = useQuery({
    queryKey: ["partners"],
    queryFn: () => api<Partner[]>("/api/partners"),
  });
  const { data: products } = useQuery({
    queryKey: ["products"],
    queryFn: () => api<Product[]>("/api/products"),
  });
  const { data: taxes } = useQuery({
    queryKey: ["taxes"],
    queryFn: () => api<Tax[]>("/api/taxes"),
  });
  const { data: accounts } = useQuery({
    queryKey: ["accounts"],
    queryFn: () => api<Account[]>("/api/accounts"),
  });
  const { data: fiscalPositions } = useQuery({
    queryKey: ["fiscal-positions"],
    queryFn: () => api<{ id: number; name: string }[]>("/api/config/fiscal-positions"),
  });
  const { data: bankAccounts } = useQuery({
    queryKey: ["config-bank-accounts"],
    queryFn: () => api<any[]>("/api/config/bank-accounts"),
  });
  const { data: paymentMethods } = useQuery({
    queryKey: ["payment-methods"],
    queryFn: () => api<any[]>("/api/config/payment-methods"),
  });
  const { data: journalEntry } = useQuery({
    queryKey: ["journal-entry", journalEntryId],
    queryFn: () => api<JournalEntry>(`/api/journal-entries/${journalEntryId}`),
    enabled: !!journalEntryId && tab === "journal",
  });

  const customers = useMemo(
    () => (partners || []).filter((p) => p.customer),
    [partners]
  );

  const incomeAccounts = useMemo(
    () =>
      (accounts || []).filter(
        (a) => a.type === "Income" || a.type === "INCOME" || a.type === "Other Income" || a.code.startsWith("4")
      ),
    [accounts]
  );

  const defaultIncomeAccountId = useMemo(() => {
    const a = (accounts || []).find((x) => x.code === "400000" || x.code === "4000") || incomeAccounts[0];
    return a ? String(a.id) : "";
  }, [accounts, incomeAccounts]);

  const accountOptions = useMemo(() => {
    const preferred = incomeAccounts;
    const extras = (accounts || []).filter((a) => !preferred.some((p) => p.id === a.id));
    return [...preferred, ...extras];
  }, [accounts, incomeAccounts]);

  const liveTotals = useMemo(() => {
    let untaxed = 0;
    let taxAmt = 0;
    for (const l of lines) {
      const sub = Number(l.quantity || 0) * Number(l.unitPrice || 0);
      untaxed += sub;
      const tax = taxes?.find((t) => String(t.id) === l.taxId);
      if (tax) taxAmt += (sub * Number(tax.rate)) / 100;
    }
    return {
      untaxed: Math.round(untaxed * 100) / 100,
      tax: Math.round(taxAmt * 100) / 100,
      total: Math.round((untaxed + taxAmt) * 100) / 100,
    };
  }, [lines, taxes]);

  function loadInvoice(inv: CustomerInvoice) {
    setId(inv.id);
    setName(inv.name);
    setState(inv.state);
    setPartnerId(String(inv.partnerId));
    setInvoiceDate(inv.invoiceDate || today());
    setDueDate(inv.dueDate || "");
    setNarration(inv.narration || "");
    setOther({
      customerReference: inv.customerReference || "",
      salesperson: inv.salesperson || "",
      salesTeam: inv.salesTeam || "Sales",
      recipientBank: inv.recipientBank || "",
      paymentReference: inv.paymentReference || "Standard communication",
      deliveryDate: inv.deliveryDate || "",
      campaign: inv.campaign || "",
      medium: inv.medium || "",
      source: inv.source || "",
      companyName: inv.companyName || "YourCompany",
      incoterm: inv.incoterm || "",
      incotermLocation: inv.incotermLocation || "",
      fiscalPositionId: inv.fiscalPositionId ? String(inv.fiscalPositionId) : "",
      inalterabilityHash: inv.inalterabilityHash || "",
      paymentMethod: inv.paymentMethod || "",
      autoPost: inv.autoPost || "No",
      reviewed: !!inv.reviewed,
    });
    setJournalEntryId(inv.journalEntryId);
    setZatcaQrBase64(inv.zatcaQrBase64);
    setLines(
      inv.lines?.length
        ? inv.lines.map((l) => ({
            key: uid(),
            productId: l.productId ? String(l.productId) : "",
            accountId: l.accountId ? String(l.accountId) : defaultIncomeAccountId,
            description: l.description || l.productName || "",
            quantity: Number(l.quantity),
            unitPrice: Number(l.unitPrice),
            taxId: l.taxId ? String(l.taxId) : "",
          }))
        : [emptyLine(defaultIncomeAccountId)]
    );
    setTotals({
      untaxed: Number(inv.amountUntaxed),
      tax: Number(inv.amountTax),
      total: Number(inv.amountTotal),
    });
    setTab("lines");
    setError(null);
    setOpen(true);
  }

  function openNew() {
    setId(null);
    setName("Draft");
    setState("DRAFT");
    setPartnerId("");
    setInvoiceDate(today());
    setDueDate("");
    setNarration("");
    setOther({
      customerReference: "",
      salesperson: "",
      salesTeam: "Sales",
      recipientBank: bankAccounts?.[0]
        ? `${bankAccounts[0].accountNumber || bankAccounts[0].name} (trusted)`
        : "",
      paymentReference: "Standard communication",
      deliveryDate: "",
      campaign: "",
      medium: "",
      source: "",
      companyName: "YourCompany",
      incoterm: "",
      incotermLocation: "",
      fiscalPositionId: "",
      inalterabilityHash: "",
      paymentMethod: "",
      autoPost: "No",
      reviewed: false,
    });
    setJournalEntryId(undefined);
    setZatcaQrBase64(undefined);
    setLines([emptyLine(defaultIncomeAccountId)]);
    setTotals({ untaxed: 0, tax: 0, total: 0 });
    setTab("lines");
    setError(null);
    setOpen(true);
  }

  function payload() {
    return {
      partnerId: Number(partnerId),
      invoiceDate,
      dueDate: dueDate || null,
      narration: narration || null,
      customerReference: other.customerReference || null,
      salesperson: other.salesperson || null,
      salesTeam: other.salesTeam || null,
      recipientBank: other.recipientBank || null,
      paymentReference: other.paymentReference || null,
      deliveryDate: other.deliveryDate || null,
      campaign: other.campaign || null,
      medium: other.medium || null,
      source: other.source || null,
      companyName: other.companyName || null,
      incoterm: other.incoterm || null,
      incotermLocation: other.incotermLocation || null,
      fiscalPositionId: other.fiscalPositionId ? Number(other.fiscalPositionId) : null,
      inalterabilityHash: other.inalterabilityHash || null,
      paymentMethod: other.paymentMethod || null,
      autoPost: other.autoPost || "No",
      reviewed: other.reviewed,
      lines: lines
        .filter((l) => l.productId || l.description)
        .map((l) => ({
          productId: l.productId ? Number(l.productId) : null,
          description: l.description || null,
          quantity: Number(l.quantity),
          unitPrice: Number(l.unitPrice),
          taxId: l.taxId ? Number(l.taxId) : null,
          accountId: l.accountId ? Number(l.accountId) : null,
        })),
    };
  }

  const save = useMutation({
    mutationFn: () =>
      id
        ? api<CustomerInvoice>(`/api/customer-invoices/${id}`, {
            method: "PUT",
            body: JSON.stringify(payload()),
          })
        : api<CustomerInvoice>("/api/customer-invoices", {
            method: "POST",
            body: JSON.stringify(payload()),
          }),
    onSuccess: (inv) => {
      qc.invalidateQueries({ queryKey: ["customer-invoices"] });
      loadInvoice(inv);
    },
    onError: (e: any) => setError(e.message),
  });

  const confirmInv = useMutation({
    mutationFn: async () => {
      let invId = id;
      if (!invId || state === "DRAFT") {
        const saved = await save.mutateAsync();
        invId = saved.id;
      }
      return api<CustomerInvoice>(`/api/customer-invoices/${invId}/confirm`, { method: "POST" });
    },
    onSuccess: (inv) => {
      qc.invalidateQueries({ queryKey: ["customer-invoices"] });
      qc.invalidateQueries({ queryKey: ["journal-entries"] });
      qc.invalidateQueries({ queryKey: ["journal-items"] });
      loadInvoice(inv);
      setTab("journal");
    },
    onError: (e: any) => setError(e.message),
  });

  const pay = useMutation({
    mutationFn: (invId: number) =>
      api<CustomerInvoice>(`/api/customer-invoices/${invId}/pay`, { method: "POST" }),
    onSuccess: (inv) => {
      qc.invalidateQueries({ queryKey: ["customer-invoices"] });
      qc.invalidateQueries({ queryKey: ["payments"] });
      qc.invalidateQueries({ queryKey: ["journal-entries"] });
      qc.invalidateQueries({ queryKey: ["journal-items"] });
      loadInvoice(inv);
    },
    onError: (e: any) => setError(e.message),
  });

  const createCreditNote = useMutation({
    mutationFn: (invId: number) =>
      api<CustomerInvoice>(`/api/customer-invoices/${invId}/credit-note`, { method: "POST" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["customer-invoices"] });
      qc.invalidateQueries({ queryKey: ["credit-notes"] });
      setOpen(false);
      window.location.href = "/sales/credit-notes";
    },
    onError: (e: any) => setError(e.message),
  });

  const cancelInv = useMutation({
    mutationFn: (invId: number) =>
      api<CustomerInvoice>(`/api/customer-invoices/${invId}/cancel`, { method: "POST" }),
    onSuccess: (inv) => {
      qc.invalidateQueries({ queryKey: ["customer-invoices"] });
      qc.invalidateQueries({ queryKey: ["journal-entries"] });
      qc.invalidateQueries({ queryKey: ["journal-items"] });
      loadInvoice(inv);
    },
    onError: (e: any) => setError(e.message),
  });

  const resetDraft = useMutation({
    mutationFn: (invId: number) =>
      api<CustomerInvoice>(`/api/customer-invoices/${invId}/reset-to-draft`, { method: "POST" }),
    onSuccess: (inv) => {
      qc.invalidateQueries({ queryKey: ["customer-invoices"] });
      qc.invalidateQueries({ queryKey: ["journal-entries"] });
      qc.invalidateQueries({ queryKey: ["journal-items"] });
      loadInvoice(inv);
      setTab("lines");
    },
    onError: (e: any) => setError(e.message),
  });

  const removeInv = useMutation({
    mutationFn: (invId: number) => api(`/api/customer-invoices/${invId}`, { method: "DELETE" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["customer-invoices"] });
      setOpen(false);
    },
    onError: (e: any) => setError(e.message),
  });

  const readOnly = state !== "DRAFT";
  const displayTotals = state === "DRAFT" ? liveTotals : totals;
  const ribbonState =
    state === "CANCELLED" ? "Cancelled" : state === "DRAFT" ? "Draft" : state === "PAID" ? "Paid" : "Posted";

  return (
    <div>
      <PageHeader
        title={t("pages.salesInvoices.title")}
        subtitle={t("pages.salesInvoices.subtitle")}
        action={
          <button className="btn-primary" onClick={openNew}>
            + New
          </button>
        }
      />

      <InvoicingOnboardingBanner onCreateInvoice={openNew} />

      {searchBar}

      <div className="card overflow-hidden">
        {isLoading ? (
          <Spinner />
        ) : total === 0 && !emptyMessage ? (
          <EmptyState message="No invoices yet. Create a draft invoice or invoice a sale order." />
        ) : filtered.length === 0 ? (
          <EmptyState message={emptyMessage || "No records match your filters."} />
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
              <tr>
                <th className="px-4 py-3">Number</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Total</th>
              </tr>
            </thead>
            <GroupedTable
              grouped={grouped}
              colSpan={5}
              renderRow={(inv) => (
                <tr
                  key={inv.id}
                  className="cursor-pointer hover:bg-gray-50"
                  onClick={() => loadInvoice(inv)}
                >
                  <td className="px-4 py-3 font-medium text-brand">{inv.name}</td>
                  <td className="px-4 py-3">{inv.partnerName}</td>
                  <td className="px-4 py-3 text-gray-600">{inv.invoiceDate}</td>
                  <td className="px-4 py-3">
                    <StateBadge state={inv.state} />
                  </td>
                  <td className="px-4 py-3 text-right font-medium">{money(inv.amountTotal)}</td>
                </tr>
              )}
            />
          </table>
        )}
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={id ? `Invoices / ${name}` : "Invoices / Draft Invoice"}
        wide
      >
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {state === "DRAFT" && (
                <button
                  className="btn-primary"
                  disabled={confirmInv.isPending || !partnerId}
                  onClick={() => confirmInv.mutate()}
                >
                  {confirmInv.isPending ? "Confirming..." : "Confirm"}
                </button>
              )}
              {state === "DRAFT" && (
                <button className="btn-secondary" disabled={save.isPending} onClick={() => save.mutate()}>
                  {save.isPending ? "Saving..." : "Save"}
                </button>
              )}
              {state === "POSTED" && (
                <button
                  className="btn-primary"
                  disabled={pay.isPending}
                  onClick={() => id && pay.mutate(id)}
                >
                  {pay.isPending ? "Registering..." : "Register Payment"}
                </button>
              )}
              {id && (
                <button
                  className="btn-secondary"
                  onClick={() => downloadBlob(`/api/customer-invoices/${id}/pdf`, `${name || "invoice"}.pdf`)}
                >
                  Download PDF
                </button>
              )}
              {(state === "POSTED" || state === "PAID") && (
                <button
                  className="btn-secondary"
                  disabled={createCreditNote.isPending || !id}
                  onClick={() => {
                    if (confirm("Create a credit note reversing this invoice?")) {
                      id && createCreditNote.mutate(id);
                    }
                  }}
                >
                  {createCreditNote.isPending ? "Creating..." : "Credit Note"}
                </button>
              )}
              {(state === "POSTED" || state === "CANCELLED") && (
                <button
                  className="btn-secondary"
                  disabled={resetDraft.isPending || !id}
                  onClick={() => {
                    if (confirm("Reset to draft? Journal items will be removed so you can edit lines.")) {
                      id && resetDraft.mutate(id);
                    }
                  }}
                >
                  {resetDraft.isPending ? "Resetting..." : "Reset to Draft"}
                </button>
              )}
              {(state === "DRAFT" || state === "POSTED") && (
                <button
                  className="btn-danger"
                  disabled={cancelInv.isPending || !id}
                  onClick={() => {
                    if (confirm("Cancel this invoice?")) id && cancelInv.mutate(id);
                  }}
                >
                  {cancelInv.isPending ? "Cancelling..." : "Cancel"}
                </button>
              )}
              {(state === "DRAFT" || state === "CANCELLED") && id && (
                <button
                  className="btn-danger"
                  disabled={removeInv.isPending}
                  onClick={() => {
                    if (confirm("Permanently delete this invoice?")) removeInv.mutate(id);
                  }}
                >
                  {removeInv.isPending ? "Deleting..." : "Delete"}
                </button>
              )}
              {state === "PAID" && (
                <span className="text-sm font-medium text-emerald-600">Fully paid & reconciled</span>
              )}
              {state === "CANCELLED" && (
                <span className="text-sm font-medium text-red-600">Cancelled</span>
              )}
            </div>
            <StatusRibbon steps={["Draft", "Posted", "Paid"]} current={ribbonState === "Cancelled" ? "Draft" : ribbonState} />
          </div>

          {error && <ErrorBox message={error} />}

          <div>
            <div className="text-sm text-gray-500">Customer Invoice</div>
            <h2 className="text-2xl font-semibold text-gray-900">
              {state === "DRAFT" ? "Draft" : name}
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div>
              <HelpLabel>Customer</HelpLabel>
              <select
                className="input"
                disabled={readOnly}
                value={partnerId}
                onChange={(e) => setPartnerId(e.target.value)}
              >
                <option value="">Search a name or Tax ID...</option>
                {customers.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-3">
              <div>
                <HelpLabel>Invoice Date</HelpLabel>
                <input
                  className="input"
                  type="date"
                  disabled={readOnly}
                  value={invoiceDate}
                  onChange={(e) => setInvoiceDate(e.target.value)}
                />
              </div>
              <div>
                <HelpLabel>Due Date</HelpLabel>
                <input
                  className="input"
                  type="date"
                  disabled={readOnly}
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                />
              </div>
              <div>
                <HelpLabel>Journal</HelpLabel>
                <input className="input bg-gray-50" disabled value="Sales" />
              </div>
            </div>
          </div>

          <div className="flex gap-4 border-b border-gray-200 text-sm">
            {(
              [
                ["lines", "Invoice Lines"],
                ["journal", "Journal Items"],
                ["other", "Other Info"],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                className={`pb-2 ${
                  tab === k ? "border-b-2 border-brand font-medium text-brand" : "text-gray-500"
                }`}
                onClick={() => setTab(k)}
              >
                {label}
              </button>
            ))}
          </div>

          {tab === "lines" && (
            <div className="space-y-3">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
                  <tr>
                    <th className="px-2 py-2">Product</th>
                    <th className="px-2 py-2">Account</th>
                    <th className="px-2 py-2 w-24">Quantity</th>
                    <th className="px-2 py-2 w-28">Price</th>
                    <th className="px-2 py-2">Taxes</th>
                    <th className="px-2 py-2 text-right">Amount</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {lines.map((line, idx) => {
                    const amount = Number(line.quantity) * Number(line.unitPrice);
                    return (
                      <tr key={line.key} className="border-b border-gray-50">
                        <td className="px-2 py-1">
                          <select
                            className="input"
                            disabled={readOnly}
                            value={line.productId}
                            onChange={(e) => {
                              const p = products?.find((x) => String(x.id) === e.target.value);
                              setLines((rows) =>
                                rows.map((r, i) =>
                                  i === idx
                                    ? {
                                        ...r,
                                        productId: e.target.value,
                                        description: p?.name || r.description,
                                        unitPrice: p ? Number(p.salePrice) : r.unitPrice,
                                        taxId: p?.taxId ? String(p.taxId) : r.taxId,
                                      }
                                    : r
                                )
                              );
                            }}
                          >
                            <option value="">—</option>
                            {(products || []).map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.name}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-2 py-1">
                          <select
                            className="input"
                            disabled={readOnly}
                            value={line.accountId}
                            onChange={(e) =>
                              setLines((rows) =>
                                rows.map((r, i) =>
                                  i === idx ? { ...r, accountId: e.target.value } : r
                                )
                              )
                            }
                          >
                            <option value="">—</option>
                            {accountOptions.map((a) => (
                              <option key={a.id} value={a.id}>
                                {a.code} {a.name}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-2 py-1">
                          <input
                            className="input"
                            type="number"
                            disabled={readOnly}
                            value={line.quantity}
                            onChange={(e) =>
                              setLines((rows) =>
                                rows.map((r, i) =>
                                  i === idx ? { ...r, quantity: Number(e.target.value) } : r
                                )
                              )
                            }
                          />
                        </td>
                        <td className="px-2 py-1">
                          <input
                            className="input"
                            type="number"
                            step="0.01"
                            disabled={readOnly}
                            value={line.unitPrice}
                            onChange={(e) =>
                              setLines((rows) =>
                                rows.map((r, i) =>
                                  i === idx ? { ...r, unitPrice: Number(e.target.value) } : r
                                )
                              )
                            }
                          />
                        </td>
                        <td className="px-2 py-1">
                          <select
                            className="input"
                            disabled={readOnly}
                            value={line.taxId}
                            onChange={(e) =>
                              setLines((rows) =>
                                rows.map((r, i) => (i === idx ? { ...r, taxId: e.target.value } : r))
                              )
                            }
                          >
                            <option value="">—</option>
                            {(taxes || []).map((t) => (
                              <option key={t.id} value={t.id}>
                                {t.name}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-2 py-1 text-right">{money(amount)}</td>
                        <td className="px-2 py-1">
                          {!readOnly && lines.length > 1 && (
                            <button
                              type="button"
                              className="text-red-600"
                              onClick={() => setLines((rows) => rows.filter((_, i) => i !== idx))}
                            >
                              ✕
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {!readOnly && (
                <div className="flex flex-wrap gap-4 text-sm text-brand">
                  <button type="button" onClick={() => setLines((r) => [...r, emptyLine(defaultIncomeAccountId)])}>
                    Add a line
                  </button>
                  <span className="text-gray-300">|</span>
                  <span className="text-gray-400">Add a section</span>
                  <span className="text-gray-300">|</span>
                  <span className="text-gray-400">Add a note</span>
                </div>
              )}
            </div>
          )}

          {tab === "journal" && (
            <div className="space-y-3">
              {!journalEntryId ? (
                <div className="rounded-md border border-dashed border-gray-200 bg-gray-50 p-6 text-center text-sm text-gray-500">
                  {state === "DRAFT" && (
                    <>
                      No journal items yet. Click <strong>Confirm</strong> to post and generate accounting
                      entries.
                    </>
                  )}
                  {state === "CANCELLED" && (
                    <>
                      Journal items were removed. Click <strong>Reset to Draft</strong>, edit lines, then{" "}
                      <strong>Confirm</strong> again.
                    </>
                  )}
                  {state !== "DRAFT" && state !== "CANCELLED" && "No journal entry linked."}
                </div>
              ) : !journalEntry ? (
                <Spinner />
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-gray-600">
                    <span>
                      Entry <span className="font-medium text-brand">{journalEntry.entryNumber}</span> ·{" "}
                      {journalEntry.journalName} · {journalEntry.entryDate}
                    </span>
                    {(state === "POSTED" || state === "CANCELLED") && (
                      <button
                        type="button"
                        className="btn-secondary text-xs"
                        onClick={() => {
                          if (
                            confirm(
                              "Reset to draft to edit invoice lines? Journal items will be deleted and recreated on Confirm."
                            )
                          ) {
                            id && resetDraft.mutate(id);
                          }
                        }}
                      >
                        Edit via Reset to Draft
                      </button>
                    )}
                  </div>
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
                      <tr>
                        <th className="px-3 py-2">Account</th>
                        <th className="px-3 py-2">Partner</th>
                        <th className="px-3 py-2">Label</th>
                        <th className="px-3 py-2 text-right">Debit</th>
                        <th className="px-3 py-2 text-right">Credit</th>
                        <th className="px-3 py-2 text-right">Residual</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {journalEntry.lines.map((l) => (
                        <tr key={l.id}>
                          <td className="px-3 py-2">
                            {l.accountCode} {l.accountName}
                          </td>
                          <td className="px-3 py-2 text-gray-600">{l.partnerName || "-"}</td>
                          <td className="px-3 py-2 text-gray-600">{l.label}</td>
                          <td className="px-3 py-2 text-right">
                            {Number(l.debit) ? money(l.debit) : ""}
                          </td>
                          <td className="px-3 py-2 text-right">
                            {Number(l.credit) ? money(l.credit) : ""}
                          </td>
                          <td className="px-3 py-2 text-right text-gray-500">
                            {l.amountResidual != null ? money(l.amountResidual) : ""}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="border-t font-semibold">
                        <td className="px-3 py-2" colSpan={3}>
                          Total
                        </td>
                        <td className="px-3 py-2 text-right">
                          {money(journalEntry.lines.reduce((s, l) => s + Number(l.debit), 0))}
                        </td>
                        <td className="px-3 py-2 text-right">
                          {money(journalEntry.lines.reduce((s, l) => s + Number(l.credit), 0))}
                        </td>
                        <td />
                      </tr>
                    </tfoot>
                  </table>
                  <p className="text-xs text-gray-500">
                    To change amounts or accounts: use <strong>Reset to Draft</strong>, update Invoice Lines,
                    then <strong>Confirm</strong> again. Journal items are rebuilt automatically.
                  </p>
                </>
              )}
            </div>
          )}

          {tab === "other" && (
            <div className="grid grid-cols-1 gap-10 md:grid-cols-2">
              <div className="space-y-6">
                <div className="space-y-3">
                  <h3 className="border-b border-gray-200 pb-1 text-xs font-semibold uppercase tracking-wider text-gray-400">
                    Invoice
                  </h3>
                  <div>
                    <HelpLabel>Customer Reference</HelpLabel>
                    <input
                      className="input"
                      disabled={readOnly}
                      value={other.customerReference}
                      onChange={(e) => setOther({ ...other, customerReference: e.target.value })}
                    />
                  </div>
                  <div>
                    <HelpLabel>Salesperson</HelpLabel>
                    <input
                      className="input"
                      disabled={readOnly}
                      value={other.salesperson}
                      onChange={(e) => setOther({ ...other, salesperson: e.target.value })}
                      placeholder="Search a user..."
                    />
                  </div>
                  <div>
                    <HelpLabel>Sales Team</HelpLabel>
                    <input
                      className="input"
                      disabled={readOnly}
                      value={other.salesTeam}
                      onChange={(e) => setOther({ ...other, salesTeam: e.target.value })}
                    />
                  </div>
                  <div>
                    <HelpLabel>Recipient Bank</HelpLabel>
                    <select
                      className="input"
                      disabled={readOnly}
                      value={other.recipientBank}
                      onChange={(e) => setOther({ ...other, recipientBank: e.target.value })}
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
                  <div>
                    <HelpLabel>Payment Reference</HelpLabel>
                    <input
                      className="input"
                      disabled={readOnly}
                      value={other.paymentReference}
                      onChange={(e) => setOther({ ...other, paymentReference: e.target.value })}
                    />
                  </div>
                  <div>
                    <HelpLabel>Delivery Date</HelpLabel>
                    <input
                      className="input"
                      type="date"
                      disabled={readOnly}
                      value={other.deliveryDate}
                      onChange={(e) => setOther({ ...other, deliveryDate: e.target.value })}
                    />
                  </div>
                </div>

                <div className="space-y-3">
                  <h3 className="border-b border-gray-200 pb-1 text-xs font-semibold uppercase tracking-wider text-gray-400">
                    Marketing
                  </h3>
                  <div>
                    <HelpLabel>Campaign</HelpLabel>
                    <input
                      className="input"
                      disabled={readOnly}
                      value={other.campaign}
                      onChange={(e) => setOther({ ...other, campaign: e.target.value })}
                    />
                  </div>
                  <div>
                    <HelpLabel>Medium</HelpLabel>
                    <input
                      className="input"
                      disabled={readOnly}
                      value={other.medium}
                      onChange={(e) => setOther({ ...other, medium: e.target.value })}
                    />
                  </div>
                  <div>
                    <HelpLabel>Source</HelpLabel>
                    <input
                      className="input"
                      disabled={readOnly}
                      value={other.source}
                      onChange={(e) => setOther({ ...other, source: e.target.value })}
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="border-b border-gray-200 pb-1 text-xs font-semibold uppercase tracking-wider text-gray-400">
                  Accounting
                </h3>
                <div>
                  <HelpLabel>Company</HelpLabel>
                  <input
                    className="input"
                    disabled={readOnly}
                    value={other.companyName}
                    onChange={(e) => setOther({ ...other, companyName: e.target.value })}
                  />
                </div>
                <div>
                  <HelpLabel>Incoterm</HelpLabel>
                  <input
                    className="input"
                    disabled={readOnly}
                    placeholder="Define a default in the settings"
                    value={other.incoterm}
                    onChange={(e) => setOther({ ...other, incoterm: e.target.value })}
                  />
                </div>
                <div>
                  <HelpLabel>Incoterm Location</HelpLabel>
                  <input
                    className="input"
                    disabled={readOnly}
                    value={other.incotermLocation}
                    onChange={(e) => setOther({ ...other, incotermLocation: e.target.value })}
                  />
                </div>
                <div>
                  <HelpLabel>Fiscal Position</HelpLabel>
                  <select
                    className="input"
                    disabled={readOnly}
                    value={other.fiscalPositionId}
                    onChange={(e) => setOther({ ...other, fiscalPositionId: e.target.value })}
                  >
                    <option value="">—</option>
                    {(fiscalPositions || []).map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <HelpLabel>Inalterability Hash</HelpLabel>
                  <input
                    className="input bg-gray-50"
                    disabled
                    value={other.inalterabilityHash}
                    placeholder="—"
                  />
                </div>
                <div>
                  <HelpLabel>Payment Method</HelpLabel>
                  <select
                    className="input"
                    disabled={readOnly}
                    value={other.paymentMethod}
                    onChange={(e) => setOther({ ...other, paymentMethod: e.target.value })}
                  >
                    <option value="">—</option>
                    {(paymentMethods || []).map((m) => (
                      <option key={m.id} value={m.name}>
                        {m.name}
                      </option>
                    ))}
                    <option value="Manual Payment">Manual Payment</option>
                  </select>
                </div>
                <div>
                  <HelpLabel>Auto-post</HelpLabel>
                  <select
                    className="input"
                    disabled={readOnly}
                    value={other.autoPost}
                    onChange={(e) => setOther({ ...other, autoPost: e.target.value })}
                  >
                    <option value="No">No</option>
                    <option value="At date">At date</option>
                  </select>
                </div>
                <div>
                  <HelpLabel>Reviewed</HelpLabel>
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      disabled={readOnly}
                      checked={other.reviewed}
                      onChange={(e) => setOther({ ...other, reviewed: e.target.checked })}
                    />
                    Reviewed
                  </label>
                </div>
              </div>
            </div>
          )}

          <div className="flex flex-col gap-6 border-t pt-4 md:flex-row md:justify-between">
            {tab !== "other" ? (
              <div className="md:w-1/2">
                <HelpLabel>Terms and Conditions</HelpLabel>
                <textarea
                  className="input min-h-[80px]"
                  disabled={readOnly}
                  value={narration}
                  onChange={(e) => setNarration(e.target.value)}
                  placeholder="Terms and Conditions"
                />
              </div>
            ) : (
              <div className="md:w-1/2" />
            )}
            <div className="w-full space-y-1 text-sm md:w-64">
              <div className="flex justify-between">
                <span className="text-gray-500">Untaxed Amount</span>
                <span>{money(displayTotals.untaxed)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Tax</span>
                <span>{money(displayTotals.tax)}</span>
              </div>
              <div className="flex justify-between border-t pt-1 font-semibold">
                <span>Total</span>
                <span>{money(displayTotals.total)}</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>Amount Due</span>
                <span>{money(state === "PAID" ? 0 : displayTotals.total)}</span>
              </div>
              {zatcaQrBase64 && (
                <div className="mt-4 rounded-lg border border-gray-200 bg-white p-3 text-center">
                  <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
                    ZATCA Phase 1 QR
                  </div>
                  <img
                    src={zatcaQrBase64}
                    alt="ZATCA QR"
                    className="mx-auto h-36 w-36"
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}
