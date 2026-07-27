"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Account, Asset, AssetModel, Journal } from "@/lib/types";
import { money } from "@/lib/format";
import { EmptyState, ErrorBox, Modal, PageHeader, Spinner, StateBadge } from "@/components/ui";
import GroupedTable from "@/components/GroupedTable";
import { useSearchViewList } from "@/hooks/useSearchViewList";
import { assetsSearchView } from "@/lib/search-view-configs";
import { useT } from "@/lib/i18n/useT";

const today = () => new Date().toISOString().slice(0, 10);

type AssetForm = {
  id?: number;
  name: string;
  purchaseValue: number;
  salvageValue: number;
  acquisitionDate: string;
  prorataDate: string;
  assetModelId: string;
  assetGroup: string;
  method: string;
  durationValue: number;
  durationUnit: string;
  computation: string;
  accumulatedDepreciation: number;
  fixedAssetAccountId: string;
  depreciationAccountId: string;
  expenseAccountId: string;
  journalId: string;
  state: string;
};

function emptyForm(defaults?: {
  fixedAssetAccountId?: string;
  depreciationAccountId?: string;
  expenseAccountId?: string;
  journalId?: string;
}): AssetForm {
  const d = today();
  return {
    name: "",
    purchaseValue: 0,
    salvageValue: 0,
    acquisitionDate: d,
    prorataDate: d,
    assetModelId: "",
    assetGroup: "",
    method: "STRAIGHT_LINE",
    durationValue: 5,
    durationUnit: "YEARS",
    computation: "CONSTANT_PERIODS",
    accumulatedDepreciation: 0,
    fixedAssetAccountId: defaults?.fixedAssetAccountId || "",
    depreciationAccountId: defaults?.depreciationAccountId || "",
    expenseAccountId: defaults?.expenseAccountId || "",
    journalId: defaults?.journalId || "",
    state: "DRAFT",
  };
}

function fromAsset(a: Asset): AssetForm {
  return {
    id: a.id,
    name: a.name || "",
    purchaseValue: Number(a.purchaseValue) || 0,
    salvageValue: Number(a.salvageValue) || 0,
    acquisitionDate: a.acquisitionDate || today(),
    prorataDate: a.prorataDate || a.acquisitionDate || today(),
    assetModelId: a.assetModel?.id?.toString() || "",
    assetGroup: a.assetGroup || a.category || "",
    method: a.method || "STRAIGHT_LINE",
    durationValue: a.durationValue || 5,
    durationUnit: a.durationUnit || "YEARS",
    computation: a.computation || "CONSTANT_PERIODS",
    accumulatedDepreciation: Number(a.accumulatedDepreciation) || 0,
    fixedAssetAccountId: a.fixedAssetAccount?.id?.toString() || "",
    depreciationAccountId: a.depreciationAccount?.id?.toString() || "",
    expenseAccountId: a.expenseAccount?.id?.toString() || "",
    journalId: a.journal?.id?.toString() || "",
    state: a.state || "DRAFT",
  };
}

function toPayload(form: AssetForm) {
  return {
    name: form.name,
    purchaseValue: Number(form.purchaseValue),
    salvageValue: Number(form.salvageValue),
    acquisitionDate: form.acquisitionDate,
    prorataDate: form.prorataDate,
    assetGroup: form.assetGroup || null,
    category: form.assetGroup || null,
    method: form.method,
    durationValue: Number(form.durationValue),
    durationUnit: form.durationUnit,
    computation: form.computation,
    accumulatedDepreciation: Number(form.accumulatedDepreciation),
    assetModel: form.assetModelId ? { id: Number(form.assetModelId) } : null,
    fixedAssetAccount: form.fixedAssetAccountId ? { id: Number(form.fixedAssetAccountId) } : null,
    depreciationAccount: form.depreciationAccountId ? { id: Number(form.depreciationAccountId) } : null,
    expenseAccount: form.expenseAccountId ? { id: Number(form.expenseAccountId) } : null,
    journal: form.journalId ? { id: Number(form.journalId) } : null,
  };
}

function StatusRibbon({ state }: { state: string }) {
  const steps = ["DRAFT", "RUNNING"];
  return (
    <div className="flex overflow-hidden rounded-md border border-gray-200 text-xs font-semibold uppercase tracking-wide">
      {steps.map((s) => {
        const active = state === s || (state === "CLOSED" && s === "RUNNING");
        return (
          <span
            key={s}
            className={`px-4 py-2 ${
              active ? "bg-sky-100 text-sky-800" : "bg-white text-gray-400"
            }`}
          >
            {s === "DRAFT" ? "Draft" : "Running"}
          </span>
        );
      })}
      {state === "CLOSED" && (
        <span className="bg-emerald-100 px-4 py-2 text-emerald-800">Closed</span>
      )}
    </div>
  );
}

export default function AssetsPage() {
  const t = useT();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<AssetForm>(emptyForm());

  const { filtered, grouped, searchBar, emptyMessage, isLoading, total } = useSearchViewList<Asset>(
    assetsSearchView,
    ["assets"],
    "/api/assets"
  );
  const { data: accounts } = useQuery({
    queryKey: ["accounts"],
    queryFn: () => api<Account[]>("/api/accounts"),
  });
  const { data: journals } = useQuery({
    queryKey: ["journals"],
    queryFn: () => api<Journal[]>("/api/journals"),
  });
  const { data: models } = useQuery({
    queryKey: ["asset-models"],
    queryFn: () => api<AssetModel[]>("/api/config/asset-models"),
  });

  const defaults = useMemo(() => {
    const byCode = (code: string) => accounts?.find((a) => a.code === code)?.id?.toString() || "";
    return {
      fixedAssetAccountId: byCode("151000"),
      depreciationAccountId: byCode("151100"),
      expenseAccountId: byCode("650000"),
      journalId: journals?.find((j) => j.type === "GENERAL")?.id?.toString() || "",
    };
  }, [accounts, journals]);

  const bookValue = Math.max(0, Number(form.purchaseValue) - Number(form.accumulatedDepreciation));

  const save = useMutation({
    mutationFn: async () => {
      const body = toPayload(form);
      return form.id
        ? api<Asset>(`/api/assets/${form.id}`, { method: "PUT", body: JSON.stringify(body) })
        : api<Asset>("/api/assets", { method: "POST", body: JSON.stringify(body) });
    },
    onSuccess: (a) => {
      qc.invalidateQueries({ queryKey: ["assets"] });
      setForm(fromAsset(a));
      setError(null);
    },
    onError: (e: any) => setError(e.message),
  });

  const confirmAsset = useMutation({
    mutationFn: async () => {
      let id = form.id;
      if (!id || form.state === "DRAFT") {
        const saved = await save.mutateAsync();
        id = saved.id!;
      }
      return api<Asset>(`/api/assets/${id}/confirm`, { method: "POST" });
    },
    onSuccess: (a) => {
      qc.invalidateQueries({ queryKey: ["assets"] });
      setForm(fromAsset(a));
      setError(null);
    },
    onError: (e: any) => setError(e.message),
  });

  const depreciate = useMutation({
    mutationFn: (id: number) => api(`/api/assets/${id}/depreciate`, { method: "POST" }),
    onSuccess: async () => {
      qc.invalidateQueries({ queryKey: ["assets"] });
      qc.invalidateQueries({ queryKey: ["journal-entries"] });
      if (form.id) {
        const a = await api<Asset>(`/api/assets/${form.id}`);
        setForm(fromAsset(a));
      }
      setError(null);
    },
    onError: (e: any) => setError(e.message),
  });

  const remove = useMutation({
    mutationFn: (id: number) => api(`/api/assets/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["assets"] });
      setOpen(false);
    },
  });

  function openNew() {
    setForm(emptyForm(defaults));
    setError(null);
    setOpen(true);
  }

  function openEdit(a: Asset) {
    setForm(fromAsset(a));
    setError(null);
    setOpen(true);
  }

  function applyModel(modelId: string) {
    const model = models?.find((m) => String(m.id) === modelId);
    setForm((f) => ({
      ...f,
      assetModelId: modelId,
      durationValue: model?.depreciationMonths || f.durationValue,
      durationUnit: "MONTHS",
      method:
        model?.method === "LINEAR" || !model?.method ? "STRAIGHT_LINE" : model.method,
    }));
  }

  const readOnly = form.state === "RUNNING" || form.state === "CLOSED";

  return (
    <div>
      <PageHeader
        title={t("pages.assets.title")}
        subtitle={t("pages.assets.subtitle")}
        action={
          <button className="btn-primary" onClick={openNew}>
            + New Asset
          </button>
        }
      />

      {searchBar}

      <div className="card overflow-hidden">
        {isLoading ? (
          <Spinner />
        ) : total === 0 && !emptyMessage ? (
          <EmptyState message="No assets yet. Create one like in Odoo Accounting." />
        ) : filtered.length === 0 ? (
          <EmptyState message={emptyMessage || "No records match your filters."} />
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
              <tr>
                <th className="px-4 py-3">Asset Name</th>
                <th className="px-4 py-3">Model</th>
                <th className="px-4 py-3 text-right">Original Value</th>
                <th className="px-4 py-3 text-right">Book Value</th>
                <th className="px-4 py-3">Status</th>
                <th />
              </tr>
            </thead>
            <GroupedTable
              grouped={grouped}
              colSpan={6}
              renderRow={(a) => {
                const book = Number(a.bookValue ?? Number(a.purchaseValue) - Number(a.accumulatedDepreciation || 0));
                return (
                  <tr key={a.id} className="cursor-pointer hover:bg-gray-50" onClick={() => openEdit(a)}>
                    <td className="px-4 py-3 font-medium text-brand">{a.name}</td>
                    <td className="px-4 py-3 text-gray-600">{a.assetModel?.name || a.assetGroup || "-"}</td>
                    <td className="px-4 py-3 text-right">{money(a.purchaseValue)}</td>
                    <td className="px-4 py-3 text-right">{money(book)}</td>
                    <td className="px-4 py-3">
                      <StateBadge state={a.state || "DRAFT"} />
                    </td>
                    <td className="px-4 py-3 text-right space-x-2" onClick={(e) => e.stopPropagation()}>
                      {a.state === "DRAFT" && (
                        <button
                          className="text-brand hover:underline"
                          onClick={() =>
                            api<Asset>(`/api/assets/${a.id}/confirm`, { method: "POST" }).then(() =>
                              qc.invalidateQueries({ queryKey: ["assets"] })
                            )
                          }
                        >
                          Confirm
                        </button>
                      )}
                      {a.state === "RUNNING" && (
                        <button
                          className="text-brand hover:underline"
                          onClick={() => depreciate.mutate(a.id!)}
                        >
                          Compute Depreciation
                        </button>
                      )}
                    </td>
                  </tr>
                );
              }}
            />
          </table>
        )}
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={form.id ? `Assets / ${form.name || "Asset"}` : "Assets / New"}
        wide
      >
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {form.state === "DRAFT" && (
                <>
                  <button
                    type="button"
                    className="btn-primary"
                    disabled={confirmAsset.isPending || !form.name}
                    onClick={() => confirmAsset.mutate()}
                  >
                    {confirmAsset.isPending ? "Confirming..." : "Confirm"}
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    disabled={save.isPending}
                    onClick={() => save.mutate()}
                  >
                    {save.isPending ? "Saving..." : "Save"}
                  </button>
                </>
              )}
              {form.state === "RUNNING" && (
                <button
                  type="button"
                  className="btn-primary"
                  disabled={depreciate.isPending}
                  onClick={() => form.id && depreciate.mutate(form.id)}
                >
                  {depreciate.isPending ? "Computing..." : "Compute Depreciation"}
                </button>
              )}
              {form.id && form.state === "DRAFT" && (
                <button
                  type="button"
                  className="btn-danger"
                  onClick={() => {
                    if (confirm("Delete this draft asset?")) remove.mutate(form.id!);
                  }}
                >
                  Delete
                </button>
              )}
            </div>
            <StatusRibbon state={form.state} />
          </div>

          {error && <ErrorBox message={error} />}

          <div>
            <label className="label">Asset Name</label>
            <input
              className="input text-lg font-medium"
              placeholder="e.g. Laptop iBook"
              required
              disabled={readOnly}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>

          <div className="border-b border-gray-200 text-sm">
            <span className="inline-block border-b-2 border-brand px-1 pb-2 font-medium text-brand">Asset</span>
            <span className="ml-4 inline-block pb-2 text-gray-400">Bills</span>
          </div>

          <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
            {/* Asset Values */}
            <div className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-400">Asset Values</h3>
              <div>
                <label className="label">Original Value</label>
                <input
                  className="input"
                  type="number"
                  step="0.01"
                  disabled={readOnly}
                  value={form.purchaseValue}
                  onChange={(e) => setForm({ ...form, purchaseValue: Number(e.target.value) })}
                />
              </div>
              <div>
                <label className="label">Acquisition Date</label>
                <input
                  className="input"
                  type="date"
                  disabled={readOnly}
                  value={form.acquisitionDate}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      acquisitionDate: e.target.value,
                      prorataDate: form.prorataDate || e.target.value,
                    })
                  }
                />
              </div>
              <div>
                <label className="label">Asset Model</label>
                <select
                  className="input"
                  disabled={readOnly}
                  value={form.assetModelId}
                  onChange={(e) => applyModel(e.target.value)}
                >
                  <option value="">—</option>
                  {(models || []).map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Asset Group</label>
                <input
                  className="input"
                  disabled={readOnly}
                  value={form.assetGroup}
                  onChange={(e) => setForm({ ...form, assetGroup: e.target.value })}
                  placeholder="e.g. IT Equipment"
                />
              </div>
            </div>

            {/* Current Values */}
            <div className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-400">Current Values</h3>
              <div>
                <label className="label">Not Depreciable Value</label>
                <input
                  className="input"
                  type="number"
                  step="0.01"
                  disabled={readOnly}
                  value={form.salvageValue}
                  onChange={(e) => setForm({ ...form, salvageValue: Number(e.target.value) })}
                />
              </div>
              <div>
                <label className="label">Book Value</label>
                <input className="input bg-gray-50" disabled value={bookValue.toFixed(2)} />
              </div>
            </div>

            {/* Depreciation Method */}
            <div className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-400">Depreciation Method</h3>
              <div>
                <label className="label">Method</label>
                <select
                  className="input"
                  disabled={readOnly}
                  value={form.method}
                  onChange={(e) => setForm({ ...form, method: e.target.value })}
                >
                  <option value="STRAIGHT_LINE">Straight Line</option>
                </select>
              </div>
              <div>
                <label className="label">Duration</label>
                <div className="flex gap-2">
                  <input
                    className="input"
                    type="number"
                    min={1}
                    disabled={readOnly}
                    value={form.durationValue}
                    onChange={(e) => setForm({ ...form, durationValue: Number(e.target.value) })}
                  />
                  <select
                    className="input max-w-[140px]"
                    disabled={readOnly}
                    value={form.durationUnit}
                    onChange={(e) => setForm({ ...form, durationUnit: e.target.value })}
                  >
                    <option value="YEARS">Years</option>
                    <option value="MONTHS">Months</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="label">Computation</label>
                <select
                  className="input"
                  disabled={readOnly}
                  value={form.computation}
                  onChange={(e) => setForm({ ...form, computation: e.target.value })}
                >
                  <option value="CONSTANT_PERIODS">Constant Periods</option>
                </select>
              </div>
              <div>
                <label className="label">Prorata Date</label>
                <input
                  className="input"
                  type="date"
                  disabled={readOnly}
                  value={form.prorataDate}
                  onChange={(e) => setForm({ ...form, prorataDate: e.target.value })}
                />
              </div>
            </div>

            {/* Accounting */}
            <div className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-400">Accounting</h3>
              <div>
                <label className="label">Fixed Asset Account</label>
                <select
                  className="input"
                  disabled={readOnly}
                  value={form.fixedAssetAccountId}
                  onChange={(e) => setForm({ ...form, fixedAssetAccountId: e.target.value })}
                >
                  <option value="">—</option>
                  {(accounts || []).map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.code} {a.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Depreciation Account</label>
                <select
                  className="input"
                  disabled={readOnly}
                  value={form.depreciationAccountId}
                  onChange={(e) => setForm({ ...form, depreciationAccountId: e.target.value })}
                >
                  <option value="">—</option>
                  {(accounts || []).map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.code} {a.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Expense Account</label>
                <select
                  className="input"
                  disabled={readOnly}
                  value={form.expenseAccountId}
                  onChange={(e) => setForm({ ...form, expenseAccountId: e.target.value })}
                >
                  <option value="">—</option>
                  {(accounts || []).map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.code} {a.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Journal</label>
                <select
                  className="input"
                  disabled={readOnly}
                  value={form.journalId}
                  onChange={(e) => setForm({ ...form, journalId: e.target.value })}
                >
                  <option value="">—</option>
                  {(journals || []).map((j) => (
                    <option key={j.id} value={j.id}>
                      {j.code} — {j.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="max-w-md space-y-3 border-t border-gray-100 pt-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-400">Value at Import</h3>
            <div>
              <label className="label">Depreciated Amount</label>
              <input
                className="input"
                type="number"
                step="0.01"
                disabled={readOnly}
                value={form.accumulatedDepreciation}
                onChange={(e) => setForm({ ...form, accumulatedDepreciation: Number(e.target.value) })}
              />
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}
