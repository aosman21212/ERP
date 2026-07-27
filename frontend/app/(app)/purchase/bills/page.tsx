"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { downloadBlob } from "@/lib/download";
import { Account, JournalEntry, Partner, Product, Tax, VendorBill } from "@/lib/types";
import { money } from "@/lib/format";
import { EmptyState, ErrorBox, Modal, PageHeader, Spinner, StateBadge } from "@/components/ui";
import { HelpLabel, StatusRibbon } from "@/components/OdooForm";
import GroupedTable from "@/components/GroupedTable";
import { useSearchViewList } from "@/hooks/useSearchViewList";
import { vendorBillsSearchView } from "@/lib/search-view-configs";
import { useT } from "@/lib/i18n/useT";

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
const emptyLine = (defaultAccountId = ""): LineForm => ({
  key: uid(),
  productId: "",
  accountId: defaultAccountId,
  description: "",
  quantity: 1,
  unitPrice: 0,
  taxId: "",
});

export default function VendorBillsPage() {
  const t = useT();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"lines" | "journal" | "other">("lines");
  const [error, setError] = useState<string | null>(null);
  const [id, setId] = useState<number | null>(null);
  const [name, setName] = useState("Draft");
  const [state, setState] = useState("DRAFT");
  const [partnerId, setPartnerId] = useState("");
  const [billDate, setBillDate] = useState(today());
  const [dueDate, setDueDate] = useState("");
  const [narration, setNarration] = useState("");
  const [journalEntryId, setJournalEntryId] = useState<number | undefined>();
  const [lines, setLines] = useState<LineForm[]>([emptyLine()]);
  const [totals, setTotals] = useState({ untaxed: 0, tax: 0, total: 0 });

  const { filtered, grouped, searchBar, emptyMessage, isLoading, total } = useSearchViewList<VendorBill>(
    vendorBillsSearchView,
    ["vendor-bills"],
    "/api/vendor-bills",
    { documentType: "BILL" }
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
  const { data: journalEntry } = useQuery({
    queryKey: ["journal-entry", journalEntryId],
    queryFn: () => api<JournalEntry>(`/api/journal-entries/${journalEntryId}`),
    enabled: !!journalEntryId && tab === "journal",
  });

  const vendors = useMemo(() => (partners || []).filter((p) => p.vendor), [partners]);

  const expenseAccounts = useMemo(
    () =>
      (accounts || []).filter(
        (a) =>
          a.type === "Expenses" ||
          a.type === "EXPENSE" ||
          a.type === "Cost of Revenue" ||
          a.code.startsWith("6")
      ),
    [accounts]
  );

  const defaultExpenseAccountId = useMemo(() => {
    const a =
      (accounts || []).find((x) => x.code === "600000" || x.code === "6000") || expenseAccounts[0];
    return a ? String(a.id) : "";
  }, [accounts, expenseAccounts]);

  const accountOptions = useMemo(() => {
    const preferred = expenseAccounts;
    const extras = (accounts || []).filter((a) => !preferred.some((p) => p.id === a.id));
    return [...preferred, ...extras];
  }, [accounts, expenseAccounts]);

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

  function loadBill(b: VendorBill) {
    setId(b.id);
    setName(b.name);
    setState(b.state);
    setPartnerId(String(b.partnerId));
    setBillDate(b.billDate || today());
    setDueDate(b.dueDate || "");
    setNarration(b.narration || "");
    setJournalEntryId(b.journalEntryId);
    setLines(
      b.lines?.length
        ? b.lines.map((l) => ({
            key: uid(),
            productId: l.productId ? String(l.productId) : "",
            accountId: l.accountId ? String(l.accountId) : defaultExpenseAccountId,
            description: l.description || l.productName || "",
            quantity: Number(l.quantity),
            unitPrice: Number(l.unitPrice),
            taxId: l.taxId ? String(l.taxId) : "",
          }))
        : [emptyLine(defaultExpenseAccountId)]
    );
    setTotals({
      untaxed: Number(b.amountUntaxed),
      tax: Number(b.amountTax),
      total: Number(b.amountTotal),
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
    setBillDate(today());
    setDueDate("");
    setNarration("");
    setJournalEntryId(undefined);
    setLines([emptyLine(defaultExpenseAccountId)]);
    setTotals({ untaxed: 0, tax: 0, total: 0 });
    setTab("lines");
    setError(null);
    setOpen(true);
  }

  function payload() {
    return {
      partnerId: Number(partnerId),
      billDate,
      dueDate: dueDate || null,
      narration: narration || null,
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
        ? api<VendorBill>(`/api/vendor-bills/${id}`, { method: "PUT", body: JSON.stringify(payload()) })
        : api<VendorBill>("/api/vendor-bills", { method: "POST", body: JSON.stringify(payload()) }),
    onSuccess: (b) => {
      qc.invalidateQueries({ queryKey: ["vendor-bills"] });
      loadBill(b);
    },
    onError: (e: any) => setError(e.message),
  });

  const confirmBill = useMutation({
    mutationFn: async () => {
      let billId = id;
      if (!billId || state === "DRAFT") {
        const saved = await save.mutateAsync();
        billId = saved.id;
      }
      return api<VendorBill>(`/api/vendor-bills/${billId}/confirm`, { method: "POST" });
    },
    onSuccess: (b) => {
      qc.invalidateQueries({ queryKey: ["vendor-bills"] });
      qc.invalidateQueries({ queryKey: ["journal-entries"] });
      qc.invalidateQueries({ queryKey: ["journal-items"] });
      loadBill(b);
      setTab("journal");
    },
    onError: (e: any) => setError(e.message),
  });

  const pay = useMutation({
    mutationFn: (billId: number) => api<VendorBill>(`/api/vendor-bills/${billId}/pay`, { method: "POST" }),
    onSuccess: (b) => {
      qc.invalidateQueries({ queryKey: ["vendor-bills"] });
      qc.invalidateQueries({ queryKey: ["payments"] });
      qc.invalidateQueries({ queryKey: ["journal-entries"] });
      qc.invalidateQueries({ queryKey: ["journal-items"] });
      loadBill(b);
    },
    onError: (e: any) => setError(e.message),
  });

  const createCreditNote = useMutation({
    mutationFn: (billId: number) =>
      api<VendorBill>(`/api/vendor-bills/${billId}/credit-note`, { method: "POST" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["vendor-bills"] });
      qc.invalidateQueries({ queryKey: ["vendor-credit-notes"] });
      setOpen(false);
      window.location.href = "/purchase/credit-notes";
    },
    onError: (e: any) => setError(e.message),
  });

  const cancelBill = useMutation({
    mutationFn: (billId: number) =>
      api<VendorBill>(`/api/vendor-bills/${billId}/cancel`, { method: "POST" }),
    onSuccess: (b) => {
      qc.invalidateQueries({ queryKey: ["vendor-bills"] });
      qc.invalidateQueries({ queryKey: ["journal-entries"] });
      qc.invalidateQueries({ queryKey: ["journal-items"] });
      loadBill(b);
    },
    onError: (e: any) => setError(e.message),
  });

  const resetDraft = useMutation({
    mutationFn: (billId: number) =>
      api<VendorBill>(`/api/vendor-bills/${billId}/reset-to-draft`, { method: "POST" }),
    onSuccess: (b) => {
      qc.invalidateQueries({ queryKey: ["vendor-bills"] });
      qc.invalidateQueries({ queryKey: ["journal-entries"] });
      qc.invalidateQueries({ queryKey: ["journal-items"] });
      loadBill(b);
      setTab("lines");
    },
    onError: (e: any) => setError(e.message),
  });

  const removeBill = useMutation({
    mutationFn: (billId: number) => api(`/api/vendor-bills/${billId}`, { method: "DELETE" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["vendor-bills"] });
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
        title={t("pages.purchaseBills.title")}
        subtitle={t("pages.purchaseBills.subtitle")}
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
          <EmptyState message="No vendor bills yet." />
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
              renderRow={(b) => (
                <tr key={b.id} className="cursor-pointer hover:bg-gray-50" onClick={() => loadBill(b)}>
                  <td className="px-4 py-3 font-medium text-brand">{b.name}</td>
                  <td className="px-4 py-3">{b.partnerName}</td>
                  <td className="px-4 py-3 text-gray-600">{b.billDate}</td>
                  <td className="px-4 py-3">
                    <StateBadge state={b.state} />
                  </td>
                  <td className="px-4 py-3 text-right font-medium">{money(b.amountTotal)}</td>
                </tr>
              )}
            />
          </table>
        )}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title={id ? `Bills / ${name}` : "Bills / Draft Bill"} wide>
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {state === "DRAFT" && (
                <>
                  <button
                    className="btn-primary"
                    disabled={confirmBill.isPending || !partnerId}
                    onClick={() => confirmBill.mutate()}
                  >
                    {confirmBill.isPending ? "Confirming..." : "Confirm"}
                  </button>
                  <button className="btn-secondary" disabled={save.isPending} onClick={() => save.mutate()}>
                    {save.isPending ? "Saving..." : "Save"}
                  </button>
                </>
              )}
              {state === "POSTED" && (
                <button className="btn-primary" disabled={pay.isPending} onClick={() => id && pay.mutate(id)}>
                  {pay.isPending ? "Registering..." : "Register Payment"}
                </button>
              )}
              {id && (
                <button
                  className="btn-secondary"
                  onClick={() => downloadBlob(`/api/vendor-bills/${id}/pdf`, `${name || "bill"}.pdf`)}
                >
                  Download PDF
                </button>
              )}
              {(state === "POSTED" || state === "PAID") && (
                <button
                  className="btn-secondary"
                  disabled={createCreditNote.isPending || !id}
                  onClick={() => {
                    if (confirm("Create a credit note reversing this vendor bill?")) {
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
                  disabled={cancelBill.isPending || !id}
                  onClick={() => {
                    if (confirm("Cancel this bill?")) id && cancelBill.mutate(id);
                  }}
                >
                  {cancelBill.isPending ? "Cancelling..." : "Cancel"}
                </button>
              )}
              {(state === "DRAFT" || state === "CANCELLED") && id && (
                <button
                  className="btn-danger"
                  disabled={removeBill.isPending}
                  onClick={() => {
                    if (confirm("Permanently delete this bill?")) removeBill.mutate(id);
                  }}
                >
                  {removeBill.isPending ? "Deleting..." : "Delete"}
                </button>
              )}
              {state === "PAID" && (
                <span className="text-sm font-medium text-emerald-600">Fully paid & reconciled</span>
              )}
              {state === "CANCELLED" && (
                <span className="text-sm font-medium text-red-600">Cancelled</span>
              )}
            </div>
            <StatusRibbon
              steps={["Draft", "Posted", "Paid"]}
              current={ribbonState === "Cancelled" ? "Draft" : ribbonState}
            />
          </div>
          {error && <ErrorBox message={error} />}
          <div>
            <div className="text-sm text-gray-500">Vendor Bill</div>
            <h2 className="text-2xl font-semibold">{state === "DRAFT" ? "Draft" : name}</h2>
          </div>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div>
              <HelpLabel>Vendor</HelpLabel>
              <select
                className="input"
                disabled={readOnly}
                value={partnerId}
                onChange={(e) => setPartnerId(e.target.value)}
              >
                <option value="">Search a name...</option>
                {vendors.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-3">
              <div>
                <HelpLabel>Bill Date</HelpLabel>
                <input
                  className="input"
                  type="date"
                  disabled={readOnly}
                  value={billDate}
                  onChange={(e) => setBillDate(e.target.value)}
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
                <input className="input bg-gray-50" disabled value="Purchase" />
              </div>
            </div>
          </div>

          <div className="flex gap-4 border-b border-gray-200 text-sm">
            {(
              [
                ["lines", "Bill Lines"],
                ["journal", "Journal Items"],
                ["other", "Other Info"],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                className={`pb-2 ${tab === k ? "border-b-2 border-brand font-medium text-brand" : "text-gray-500"}`}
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
                    <th className="px-2 py-2 w-24">Qty</th>
                    <th className="px-2 py-2 w-28">Price</th>
                    <th className="px-2 py-2">Taxes</th>
                    <th className="px-2 py-2 text-right">Amount</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {lines.map((line, idx) => (
                    <tr key={line.key}>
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
                                      unitPrice: p ? Number(p.costPrice) : r.unitPrice,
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
                              rows.map((r, i) => (i === idx ? { ...r, accountId: e.target.value } : r))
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
                              rows.map((r, i) => (i === idx ? { ...r, quantity: Number(e.target.value) } : r))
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
                              rows.map((r, i) => (i === idx ? { ...r, unitPrice: Number(e.target.value) } : r))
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
                      <td className="px-2 py-1 text-right">{money(Number(line.quantity) * Number(line.unitPrice))}</td>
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
                  ))}
                </tbody>
              </table>
              {!readOnly && (
                <button type="button" className="text-sm text-brand" onClick={() => setLines((r) => [...r, emptyLine(defaultExpenseAccountId)])}>
                  Add a line
                </button>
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
                              "Reset to draft to edit bill lines? Journal items will be deleted and recreated on Confirm."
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
                    <tbody>
                      {journalEntry.lines.map((l) => (
                        <tr key={l.id}>
                          <td className="px-3 py-2">
                            {l.accountCode} {l.accountName}
                          </td>
                          <td className="px-3 py-2">{l.partnerName || "-"}</td>
                          <td className="px-3 py-2">{l.label}</td>
                          <td className="px-3 py-2 text-right">{Number(l.debit) ? money(l.debit) : ""}</td>
                          <td className="px-3 py-2 text-right">{Number(l.credit) ? money(l.credit) : ""}</td>
                          <td className="px-3 py-2 text-right text-gray-500">
                            {l.amountResidual != null ? money(l.amountResidual) : ""}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <p className="text-xs text-gray-500">
                    To change amounts: <strong>Reset to Draft</strong>, update Bill Lines, then{" "}
                    <strong>Confirm</strong>. Journal items rebuild automatically.
                  </p>
                </>
              )}
            </div>
          )}

          {tab === "other" && (
            <div>
              <HelpLabel>Terms and Conditions</HelpLabel>
              <textarea
                className="input min-h-[100px]"
                disabled={readOnly}
                value={narration}
                onChange={(e) => setNarration(e.target.value)}
              />
            </div>
          )}

          <div className="flex justify-end border-t pt-4">
            <div className="w-64 space-y-1 text-sm">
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
              <div className="flex justify-between">
                <span className="text-gray-500">Amount Due</span>
                <span>{money(state === "PAID" ? 0 : displayTotals.total)}</span>
              </div>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}
