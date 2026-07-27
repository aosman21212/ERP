"use client";

import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { OrderLine, Partner, Product, Tax } from "@/lib/types";
import { money } from "@/lib/format";
import { ErrorBox, Modal } from "@/components/ui";

interface InitialOrder {
  id: number;
  partnerId: number;
  lines: OrderLine[];
}

interface Props {
  open: boolean;
  onClose: () => void;
  title: string;
  partnerType: "customer" | "vendor";
  priceField: "salePrice" | "costPrice";
  endpoint: string;
  invalidateKey: string;
  initial?: InitialOrder | null;
  onSaved?: (order: any) => void;
}

function blankLine(): OrderLine {
  return { productId: null, description: "", quantity: 1, unitPrice: 0, taxId: null };
}

export default function OrderFormModal({
  open,
  onClose,
  title,
  partnerType,
  priceField,
  endpoint,
  invalidateKey,
  initial = null,
  onSaved,
}: Props) {
  const qc = useQueryClient();
  const [partnerId, setPartnerId] = useState<number | "">("");
  const [lines, setLines] = useState<OrderLine[]>([blankLine()]);
  const [error, setError] = useState<string | null>(null);

  const { data: partners } = useQuery({
    queryKey: ["partners", partnerType],
    queryFn: () => api<Partner[]>(`/api/partners?type=${partnerType}`),
  });
  const { data: products } = useQuery({
    queryKey: ["products"],
    queryFn: () => api<Product[]>("/api/products"),
  });
  const { data: taxes } = useQuery({
    queryKey: ["taxes"],
    queryFn: () => api<Tax[]>("/api/taxes"),
  });

  useEffect(() => {
    if (!open) return;
    if (initial) {
      setPartnerId(initial.partnerId);
      setLines(
        initial.lines?.length
          ? initial.lines.map((l) => ({
              productId: l.productId ?? null,
              description: l.description || l.productName || "",
              quantity: Number(l.quantity),
              unitPrice: Number(l.unitPrice),
              taxId: l.taxId ?? null,
            }))
          : [blankLine()]
      );
    } else {
      setPartnerId("");
      setLines([blankLine()]);
    }
    setError(null);
  }, [open, initial]);

  const save = useMutation({
    mutationFn: () => {
      const body = {
        partnerId,
        lines: lines
          .filter((l) => l.productId || (l.description && l.unitPrice))
          .map((l) => ({
            productId: l.productId || null,
            description: l.description,
            quantity: Number(l.quantity),
            unitPrice: Number(l.unitPrice),
            taxId: l.taxId || null,
          })),
      };
      if (initial?.id) {
        return api(`${endpoint}/${initial.id}`, { method: "PUT", body: JSON.stringify(body) });
      }
      return api(endpoint, { method: "POST", body: JSON.stringify(body) });
    },
    onSuccess: (order) => {
      qc.invalidateQueries({ queryKey: [invalidateKey] });
      onSaved?.(order);
      onClose();
    },
    onError: (e: any) => setError(e.message),
  });

  function updateLine(idx: number, patch: Partial<OrderLine>) {
    setLines((prev) => prev.map((l, i) => (i === idx ? { ...l, ...patch } : l)));
  }

  function onProductChange(idx: number, productId: number | null) {
    const p = products?.find((x) => x.id === productId);
    updateLine(idx, {
      productId,
      description: p?.name ?? lines[idx].description,
      unitPrice: p ? Number(p[priceField]) : lines[idx].unitPrice,
      taxId: p?.taxId ?? lines[idx].taxId,
    });
  }

  const totals = useMemo(() => {
    let untaxed = 0;
    let tax = 0;
    for (const l of lines) {
      const sub = Number(l.quantity) * Number(l.unitPrice);
      untaxed += sub;
      const t = taxes?.find((x) => x.id === l.taxId);
      if (t) tax += (sub * Number(t.rate)) / 100;
    }
    return { untaxed, tax, total: untaxed + tax };
  }, [lines, taxes]);

  const isEdit = !!initial?.id;

  return (
    <Modal open={open} onClose={onClose} title={title} wide>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (!partnerId) {
            setError("Please select a partner");
            return;
          }
          save.mutate();
        }}
      >
        {error && <ErrorBox message={error} />}

        <div>
          <label className="label">
            {partnerType === "customer" ? "Customer" : "Vendor"}
          </label>
          <select
            className="input"
            value={partnerId}
            onChange={(e) => setPartnerId(e.target.value ? Number(e.target.value) : "")}
            required
          >
            <option value="">Select {partnerType}...</option>
            {partners?.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <label className="label mb-0">Lines</label>
            <button
              type="button"
              className="text-sm text-brand hover:underline"
              onClick={() => setLines((p) => [...p, blankLine()])}
            >
              + Add line
            </button>
          </div>
          <div className="space-y-2">
            {lines.map((line, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2">
                <select
                  className="input col-span-4"
                  value={line.productId ?? ""}
                  onChange={(e) =>
                    onProductChange(idx, e.target.value ? Number(e.target.value) : null)
                  }
                >
                  <option value="">Custom / select product</option>
                  {products?.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
                <input
                  className="input col-span-2"
                  type="number"
                  step="0.001"
                  value={line.quantity}
                  onChange={(e) => updateLine(idx, { quantity: Number(e.target.value) })}
                  placeholder="Qty"
                />
                <input
                  className="input col-span-2"
                  type="number"
                  step="0.01"
                  value={line.unitPrice}
                  onChange={(e) => updateLine(idx, { unitPrice: Number(e.target.value) })}
                  placeholder="Price"
                />
                <select
                  className="input col-span-3"
                  value={line.taxId ?? ""}
                  onChange={(e) =>
                    updateLine(idx, { taxId: e.target.value ? Number(e.target.value) : null })
                  }
                >
                  <option value="">No tax</option>
                  {taxes?.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className="col-span-1 text-red-500 hover:text-red-700"
                  onClick={() => setLines((p) => p.filter((_, i) => i !== idx))}
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="flex justify-end">
          <div className="w-64 space-y-1 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-500">Untaxed</span>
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

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className="btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn-primary" disabled={save.isPending}>
            {save.isPending ? "Saving..." : isEdit ? "Update Order" : "Create Order"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
