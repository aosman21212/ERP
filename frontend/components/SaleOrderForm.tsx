"use client";

import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import {
  AnalyticAccount,
  Partner,
  Product,
  SaleOptionalLine,
  SaleOrder,
  Tax,
  Uom,
} from "@/lib/types";
import { money } from "@/lib/format";
import { ErrorBox, Modal } from "@/components/ui";
import { HelpLabel, StatusRibbon } from "@/components/OdooForm";

type LineForm = {
  key: string;
  productId: string;
  description: string;
  quantity: number;
  uomId: string;
  unitPrice: number;
  discount: number;
  taxId: string;
};

type OptLineForm = {
  key: string;
  productId: string;
  description: string;
  quantity: number;
  uomId: string;
  unitPrice: number;
  discount: number;
};

const today = () => new Date().toISOString().slice(0, 10);
const uid = () => Math.random().toString(36).slice(2);
const blankLine = (): LineForm => ({
  key: uid(),
  productId: "",
  description: "",
  quantity: 1,
  uomId: "",
  unitPrice: 0,
  discount: 0,
  taxId: "",
});
const blankOpt = (): OptLineForm => ({
  key: uid(),
  productId: "",
  description: "",
  quantity: 1,
  uomId: "",
  unitPrice: 0,
  discount: 0,
});

interface Props {
  open: boolean;
  onClose: () => void;
  initial?: SaleOrder | null;
  onSaved?: (o: SaleOrder) => void;
}

export default function SaleOrderForm({ open, onClose, initial = null, onSaved }: Props) {
  const qc = useQueryClient();
  const [tab, setTab] = useState<"lines" | "optional" | "other" | "notes">("lines");
  const [error, setError] = useState<string | null>(null);
  const [partnerId, setPartnerId] = useState("");
  const [orderDate, setOrderDate] = useState(today());
  const [lines, setLines] = useState<LineForm[]>([blankLine()]);
  const [optional, setOptional] = useState<OptLineForm[]>([]);
  const [other, setOther] = useState({
    salesperson: "",
    salesTeam: "Sales",
    companyName: "YourCompany",
    onlineSignature: true,
    onlinePayment: false,
    customerReference: "",
    tags: "",
    fiscalPositionId: "",
    analyticAccountId: "",
    sourceDocument: "",
    opportunity: "",
    campaign: "",
    medium: "",
    source: "",
    subscriptionStartDate: "",
    incoterm: "",
    incotermLocation: "",
    shippingPolicy: "ASAP",
    deliveryDate: "",
  });
  const [notes, setNotes] = useState("");

  const { data: partners } = useQuery({
    queryKey: ["partners", "customer"],
    queryFn: () => api<Partner[]>("/api/partners?type=customer"),
  });
  const { data: products } = useQuery({
    queryKey: ["products"],
    queryFn: () => api<Product[]>("/api/products"),
  });
  const { data: taxes } = useQuery({
    queryKey: ["taxes"],
    queryFn: () => api<Tax[]>("/api/taxes"),
  });
  const { data: uoms } = useQuery({
    queryKey: ["uom"],
    queryFn: () => api<Uom[]>("/api/uom"),
  });
  const { data: fiscalPositions } = useQuery({
    queryKey: ["fiscal-positions"],
    queryFn: () => api<{ id: number; name: string }[]>("/api/config/fiscal-positions"),
  });
  const { data: analyticAccounts } = useQuery({
    queryKey: ["analytic-accounts"],
    queryFn: () => api<AnalyticAccount[]>("/api/analytic-accounts"),
  });

  useEffect(() => {
    if (!open) return;
    setTab("lines");
    setError(null);
    if (initial) {
      setPartnerId(String(initial.partnerId));
      setOrderDate(initial.orderDate || today());
      setLines(
        initial.lines?.length
          ? initial.lines.map((l) => ({
              key: uid(),
              productId: l.productId ? String(l.productId) : "",
              description: l.description || l.productName || "",
              quantity: Number(l.quantity),
              uomId: l.uomId ? String(l.uomId) : "",
              unitPrice: Number(l.unitPrice),
              discount: Number(l.discount || 0),
              taxId: l.taxId ? String(l.taxId) : "",
            }))
          : [blankLine()]
      );
      setOptional(
        (initial.optionalLines || []).map((l: SaleOptionalLine) => ({
          key: uid(),
          productId: l.productId ? String(l.productId) : "",
          description: l.description || l.productName || "",
          quantity: Number(l.quantity),
          uomId: l.uomId ? String(l.uomId) : "",
          unitPrice: Number(l.unitPrice),
          discount: Number(l.discount || 0),
        }))
      );
      setOther({
        salesperson: initial.salesperson || "",
        salesTeam: initial.salesTeam || "Sales",
        companyName: initial.companyName || "YourCompany",
        onlineSignature: initial.onlineSignature !== false,
        onlinePayment: !!initial.onlinePayment,
        customerReference: initial.customerReference || "",
        tags: initial.tags || "",
        fiscalPositionId: initial.fiscalPositionId ? String(initial.fiscalPositionId) : "",
        analyticAccountId: initial.analyticAccountId ? String(initial.analyticAccountId) : "",
        sourceDocument: initial.sourceDocument || "",
        opportunity: initial.opportunity || "",
        campaign: initial.campaign || "",
        medium: initial.medium || "",
        source: initial.source || "",
        subscriptionStartDate: initial.subscriptionStartDate || "",
        incoterm: initial.incoterm || "",
        incotermLocation: initial.incotermLocation || "",
        shippingPolicy: initial.shippingPolicy || "ASAP",
        deliveryDate: initial.deliveryDate ? initial.deliveryDate.slice(0, 16) : "",
      });
      setNotes(initial.notes || "");
    } else {
      setPartnerId("");
      setOrderDate(today());
      setLines([blankLine()]);
      setOptional([]);
      setOther({
        salesperson: "",
        salesTeam: "Sales",
        companyName: "YourCompany",
        onlineSignature: true,
        onlinePayment: false,
        customerReference: "",
        tags: "",
        fiscalPositionId: "",
        analyticAccountId: "",
        sourceDocument: "",
        opportunity: "",
        campaign: "",
        medium: "",
        source: "",
        subscriptionStartDate: "",
        incoterm: "",
        incotermLocation: "",
        shippingPolicy: "ASAP",
        deliveryDate: "",
      });
      setNotes("");
    }
  }, [open, initial]);

  const totals = useMemo(() => {
    let untaxed = 0;
    let taxAmt = 0;
    for (const l of lines) {
      const sub =
        Number(l.quantity || 0) *
        Number(l.unitPrice || 0) *
        (1 - Number(l.discount || 0) / 100);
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

  function payload() {
    return {
      partnerId: Number(partnerId),
      orderDate,
      salesperson: other.salesperson || null,
      salesTeam: other.salesTeam || null,
      companyName: other.companyName || null,
      onlineSignature: other.onlineSignature,
      onlinePayment: other.onlinePayment,
      customerReference: other.customerReference || null,
      tags: other.tags || null,
      fiscalPositionId: other.fiscalPositionId ? Number(other.fiscalPositionId) : null,
      analyticAccountId: other.analyticAccountId ? Number(other.analyticAccountId) : null,
      sourceDocument: other.sourceDocument || null,
      opportunity: other.opportunity || null,
      campaign: other.campaign || null,
      medium: other.medium || null,
      source: other.source || null,
      subscriptionStartDate: other.subscriptionStartDate || null,
      incoterm: other.incoterm || null,
      incotermLocation: other.incotermLocation || null,
      shippingPolicy: other.shippingPolicy || "ASAP",
      deliveryDate: other.deliveryDate ? `${other.deliveryDate}:00` : null,
      notes: notes || null,
      lines: lines
        .filter((l) => l.productId || l.description)
        .map((l) => ({
          productId: l.productId ? Number(l.productId) : null,
          description: l.description || null,
          quantity: Number(l.quantity),
          uomId: l.uomId ? Number(l.uomId) : null,
          unitPrice: Number(l.unitPrice),
          discount: Number(l.discount || 0),
          taxId: l.taxId ? Number(l.taxId) : null,
        })),
      optionalLines: optional
        .filter((l) => l.productId || l.description)
        .map((l) => ({
          productId: l.productId ? Number(l.productId) : null,
          description: l.description || null,
          quantity: Number(l.quantity),
          uomId: l.uomId ? Number(l.uomId) : null,
          unitPrice: Number(l.unitPrice),
          discount: Number(l.discount || 0),
        })),
    };
  }

  const save = useMutation({
    mutationFn: () =>
      initial?.id
        ? api<SaleOrder>(`/api/sale-orders/${initial.id}`, {
            method: "PUT",
            body: JSON.stringify(payload()),
          })
        : api<SaleOrder>("/api/sale-orders", {
            method: "POST",
            body: JSON.stringify(payload()),
          }),
    onSuccess: (o) => {
      qc.invalidateQueries({ queryKey: ["sale-orders"] });
      onSaved?.(o);
      onClose();
    },
    onError: (e: any) => setError(e.message),
  });

  const readOnly = !!initial && initial.state !== "DRAFT";
  const ribbon =
    initial?.state === "CANCELLED"
      ? "Cancelled"
      : initial?.state === "DONE"
        ? "Done"
        : initial?.state === "CONFIRMED"
          ? "Confirmed"
          : "Quotation";

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? `Sales Orders / ${initial.name}` : "Sales Orders / New"}
      wide
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-2">
            {!readOnly && (
              <button
                className="btn-primary"
                disabled={save.isPending || !partnerId}
                onClick={() => {
                  if (!partnerId) {
                    setError("Please select a customer");
                    return;
                  }
                  save.mutate();
                }}
              >
                {save.isPending ? "Saving..." : initial ? "Save" : "Create"}
              </button>
            )}
            <button type="button" className="btn-secondary" onClick={onClose}>
              Close
            </button>
          </div>
          <StatusRibbon
            steps={["Quotation", "Confirmed", "Done"]}
            current={ribbon === "Cancelled" ? "Quotation" : ribbon}
          />
        </div>

        {error && <ErrorBox message={error} />}

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <HelpLabel>Customer</HelpLabel>
            <select
              className="input"
              disabled={readOnly}
              value={partnerId}
              onChange={(e) => setPartnerId(e.target.value)}
            >
              <option value="">Select customer...</option>
              {(partners || []).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <HelpLabel>Order Date</HelpLabel>
            <input
              type="date"
              className="input"
              disabled={readOnly}
              value={orderDate}
              onChange={(e) => setOrderDate(e.target.value)}
            />
          </div>
        </div>

        <div className="flex gap-4 border-b text-sm">
          {(
            [
              ["lines", "Order Lines"],
              ["optional", "Optional Products"],
              ["other", "Other Info"],
              ["notes", "Notes"],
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
          <div className="space-y-2">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-2 py-2">Product</th>
                  <th className="px-2 py-2">Description</th>
                  <th className="px-2 py-2 w-20">Qty</th>
                  <th className="px-2 py-2">UoM</th>
                  <th className="px-2 py-2 w-24">Unit Price</th>
                  <th className="px-2 py-2 w-20">Disc.%</th>
                  <th className="px-2 py-2">Taxes</th>
                  <th className="px-2 py-2 text-right">Amount</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {lines.map((line, idx) => {
                  const amount =
                    Number(line.quantity) *
                    Number(line.unitPrice) *
                    (1 - Number(line.discount || 0) / 100);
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
                                      uomId: p?.uomId ? String(p.uomId) : r.uomId,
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
                        <input
                          className="input"
                          disabled={readOnly}
                          value={line.description}
                          onChange={(e) =>
                            setLines((rows) =>
                              rows.map((r, i) =>
                                i === idx ? { ...r, description: e.target.value } : r
                              )
                            )
                          }
                        />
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
                        <select
                          className="input"
                          disabled={readOnly}
                          value={line.uomId}
                          onChange={(e) =>
                            setLines((rows) =>
                              rows.map((r, i) =>
                                i === idx ? { ...r, uomId: e.target.value } : r
                              )
                            )
                          }
                        >
                          <option value="">—</option>
                          {(uoms || []).map((u) => (
                            <option key={u.id} value={u.id}>
                              {u.name}
                            </option>
                          ))}
                        </select>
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
                        <input
                          className="input"
                          type="number"
                          step="0.01"
                          disabled={readOnly}
                          value={line.discount}
                          onChange={(e) =>
                            setLines((rows) =>
                              rows.map((r, i) =>
                                i === idx ? { ...r, discount: Number(e.target.value) } : r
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
                              rows.map((r, i) =>
                                i === idx ? { ...r, taxId: e.target.value } : r
                              )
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
                            className="text-red-500"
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
              <button
                type="button"
                className="text-sm text-brand"
                onClick={() => setLines((r) => [...r, blankLine()])}
              >
                Add a product
              </button>
            )}
            <div className="flex justify-end">
              <div className="w-64 space-y-1 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-500">Untaxed Amount</span>
                  <span>{money(totals.untaxed)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Tax</span>
                  <span>{money(totals.tax)}</span>
                </div>
                <div className="flex justify-between border-t pt-1 font-semibold">
                  <span>Total</span>
                  <span>{money(totals.total)}</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === "optional" && (
          <div className="space-y-2">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-2 py-2">Product</th>
                  <th className="px-2 py-2">Description</th>
                  <th className="px-2 py-2 w-20">Quantity</th>
                  <th className="px-2 py-2">UoM</th>
                  <th className="px-2 py-2 w-24">Unit Price</th>
                  <th className="px-2 py-2 w-20">Disc.%</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {optional.map((line, idx) => (
                  <tr key={line.key} className="border-b border-gray-50">
                    <td className="px-2 py-1">
                      <select
                        className="input"
                        disabled={readOnly}
                        value={line.productId}
                        onChange={(e) => {
                          const p = products?.find((x) => String(x.id) === e.target.value);
                          setOptional((rows) =>
                            rows.map((r, i) =>
                              i === idx
                                ? {
                                    ...r,
                                    productId: e.target.value,
                                    description: p?.name || r.description,
                                    unitPrice: p ? Number(p.salePrice) : r.unitPrice,
                                    uomId: p?.uomId ? String(p.uomId) : r.uomId,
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
                      <input
                        className="input"
                        disabled={readOnly}
                        value={line.description}
                        onChange={(e) =>
                          setOptional((rows) =>
                            rows.map((r, i) =>
                              i === idx ? { ...r, description: e.target.value } : r
                            )
                          )
                        }
                      />
                    </td>
                    <td className="px-2 py-1">
                      <input
                        className="input"
                        type="number"
                        disabled={readOnly}
                        value={line.quantity}
                        onChange={(e) =>
                          setOptional((rows) =>
                            rows.map((r, i) =>
                              i === idx ? { ...r, quantity: Number(e.target.value) } : r
                            )
                          )
                        }
                      />
                    </td>
                    <td className="px-2 py-1">
                      <select
                        className="input"
                        disabled={readOnly}
                        value={line.uomId}
                        onChange={(e) =>
                          setOptional((rows) =>
                            rows.map((r, i) =>
                              i === idx ? { ...r, uomId: e.target.value } : r
                            )
                          )
                        }
                      >
                        <option value="">—</option>
                        {(uoms || []).map((u) => (
                          <option key={u.id} value={u.id}>
                            {u.name}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-2 py-1">
                      <input
                        className="input"
                        type="number"
                        step="0.01"
                        disabled={readOnly}
                        value={line.unitPrice}
                        onChange={(e) =>
                          setOptional((rows) =>
                            rows.map((r, i) =>
                              i === idx ? { ...r, unitPrice: Number(e.target.value) } : r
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
                        value={line.discount}
                        onChange={(e) =>
                          setOptional((rows) =>
                            rows.map((r, i) =>
                              i === idx ? { ...r, discount: Number(e.target.value) } : r
                            )
                          )
                        }
                      />
                    </td>
                    <td className="px-2 py-1">
                      {!readOnly && (
                        <button
                          type="button"
                          className="text-red-500"
                          onClick={() => setOptional((rows) => rows.filter((_, i) => i !== idx))}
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
              <button
                type="button"
                className="text-sm text-brand"
                onClick={() => setOptional((r) => [...r, blankOpt()])}
              >
                Add a product
              </button>
            )}
          </div>
        )}

        {tab === "other" && (
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
            <div className="space-y-6">
              <section className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-500">Sales</h3>
                <div>
                  <HelpLabel>Salesperson</HelpLabel>
                  <input
                    className="input"
                    disabled={readOnly}
                    value={other.salesperson}
                    onChange={(e) => setOther({ ...other, salesperson: e.target.value })}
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
                  <HelpLabel>Company</HelpLabel>
                  <input
                    className="input"
                    disabled={readOnly}
                    value={other.companyName}
                    onChange={(e) => setOther({ ...other, companyName: e.target.value })}
                  />
                </div>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    disabled={readOnly}
                    checked={other.onlineSignature}
                    onChange={(e) => setOther({ ...other, onlineSignature: e.target.checked })}
                  />
                  Online signature?
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    disabled={readOnly}
                    checked={other.onlinePayment}
                    onChange={(e) => setOther({ ...other, onlinePayment: e.target.checked })}
                  />
                  Online payment?
                </label>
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
                  <HelpLabel>Tags</HelpLabel>
                  <input
                    className="input"
                    disabled={readOnly}
                    value={other.tags}
                    onChange={(e) => setOther({ ...other, tags: e.target.value })}
                  />
                </div>
              </section>

              <section className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                  Invoicing
                </h3>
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
                  <HelpLabel>Analytic Account</HelpLabel>
                  <select
                    className="input"
                    disabled={readOnly}
                    value={other.analyticAccountId}
                    onChange={(e) => setOther({ ...other, analyticAccountId: e.target.value })}
                  >
                    <option value="">—</option>
                    {(analyticAccounts || []).map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.code ? `${a.code} ` : ""}
                        {a.name}
                      </option>
                    ))}
                  </select>
                </div>
              </section>

              <section className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                  Tracking
                </h3>
                {(
                  [
                    ["sourceDocument", "Source Document"],
                    ["opportunity", "Opportunity"],
                    ["campaign", "Campaign"],
                    ["medium", "Medium"],
                    ["source", "Source"],
                  ] as const
                ).map(([key, label]) => (
                  <div key={key}>
                    <HelpLabel>{label}</HelpLabel>
                    <input
                      className="input"
                      disabled={readOnly}
                      value={other[key]}
                      onChange={(e) => setOther({ ...other, [key]: e.target.value })}
                    />
                  </div>
                ))}
              </section>
            </div>

            <div className="space-y-6">
              <section className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                  Subscription
                </h3>
                <div>
                  <HelpLabel>Start Date</HelpLabel>
                  <input
                    type="date"
                    className="input"
                    disabled={readOnly}
                    value={other.subscriptionStartDate}
                    onChange={(e) =>
                      setOther({ ...other, subscriptionStartDate: e.target.value })
                    }
                  />
                </div>
              </section>

              <section className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                  Delivery
                </h3>
                <div>
                  <HelpLabel>Incoterm</HelpLabel>
                  <input
                    className="input"
                    disabled={readOnly}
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
                  <HelpLabel>Shipping Policy</HelpLabel>
                  <select
                    className="input"
                    disabled={readOnly}
                    value={other.shippingPolicy}
                    onChange={(e) => setOther({ ...other, shippingPolicy: e.target.value })}
                  >
                    <option value="ASAP">As soon as possible</option>
                    <option value="ONE_STEP">When all products are ready</option>
                  </select>
                </div>
                <div>
                  <HelpLabel>Delivery Date</HelpLabel>
                  <input
                    type="datetime-local"
                    className="input"
                    disabled={readOnly}
                    value={other.deliveryDate}
                    onChange={(e) => setOther({ ...other, deliveryDate: e.target.value })}
                  />
                </div>
              </section>
            </div>
          </div>
        )}

        {tab === "notes" && (
          <div>
            <HelpLabel>Terms and Conditions / Notes</HelpLabel>
            <textarea
              className="input min-h-[160px]"
              disabled={readOnly}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Terms and conditions..."
            />
          </div>
        )}
      </div>
    </Modal>
  );
}
