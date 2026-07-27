"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { ColumnDef, ConfigPageDef, FieldDef } from "@/lib/settings-nav";
import { EmptyState, ErrorBox, Modal, PageHeader, Spinner } from "@/components/ui";
import { useSearchViewList } from "@/hooks/useSearchViewList";
import { getSearchViewConfig } from "@/lib/search-view-configs";
import { useT } from "@/lib/i18n/useT";

function cellValue(row: any, col: ColumnDef) {
  if (col.render) return col.render(row);
  const v = row[col.key];
  return v == null ? "" : String(v);
}

function defaultForm(fields: FieldDef[]) {
  const f: Record<string, any> = {};
  for (const field of fields) {
    if (field.type === "boolean") f[field.key] = true;
    else if (field.type === "number") f[field.key] = 0;
    else if (field.type === "relation") f[field.key] = "";
    else f[field.key] = "";
  }
  return f;
}

function buildPayload(fields: FieldDef[], form: Record<string, any>) {
  const payload: Record<string, any> = {};
  if (form.id) payload.id = form.id;
  for (const field of fields) {
    if (field.type === "relation") {
      const id = form[field.key];
      payload[field.key] = id ? { id: Number(id) } : null;
    } else {
      payload[field.key] = form[field.key];
    }
  }
  return payload;
}

function RelationSelect({
  field,
  value,
  onChange,
}: {
  field: FieldDef;
  value: string | number;
  onChange: (v: string) => void;
}) {
  const { data } = useQuery({
    queryKey: ["relation", field.relationApi],
    queryFn: () => api<any[]>(field.relationApi!),
    enabled: !!field.relationApi,
  });

  return (
    <select className="input" value={value ?? ""} onChange={(e) => onChange(e.target.value)}>
      <option value="">— Select —</option>
      {(data || []).map((row) => {
        const labelField = field.relationLabel || "name";
        const code = field.relationCode ? row[field.relationCode] : null;
        const label = code ? `${code} — ${row[labelField]}` : row[labelField];
        return (
          <option key={row.id} value={row.id}>
            {label}
          </option>
        );
      })}
    </select>
  );
}

export default function ConfigCrudPage({ config, slug }: { config: ConfigPageDef; slug: string }) {
  const qc = useQueryClient();
  const t = useT();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<Record<string, any>>(defaultForm(config.fields));
  const [error, setError] = useState<string | null>(null);

  const searchConfig = getSearchViewConfig(`config-${slug}`);
  const queryKey = ["config", config.apiPath];
  const { filtered, searchBar, emptyMessage, isLoading, total } = useSearchViewList<Record<string, any>>(
    searchConfig,
    queryKey,
    config.apiPath
  );

  const save = useMutation({
    mutationFn: (payload: Record<string, any>) =>
      payload.id
        ? api(`${config.apiPath}/${payload.id}`, { method: "PUT", body: JSON.stringify(payload) })
        : api(config.apiPath, { method: "POST", body: JSON.stringify(payload) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey });
      setOpen(false);
      setError(null);
    },
    onError: (e: any) => setError(e.message),
  });

  const remove = useMutation({
    mutationFn: (id: number) => api(`${config.apiPath}/${id}`, { method: "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey }),
  });

  function openNew() {
    setForm(defaultForm(config.fields));
    setError(null);
    setOpen(true);
  }

  function openEdit(row: any) {
    const f: Record<string, any> = { id: row.id };
    for (const field of config.fields) {
      if (field.type === "relation") {
        f[field.key] = row[field.key]?.id ?? "";
      } else {
        f[field.key] =
          row[field.key] ?? (field.type === "boolean" ? false : field.type === "number" ? 0 : "");
      }
    }
    setForm(f);
    setError(null);
    setOpen(true);
  }

  return (
    <div className="min-w-0 flex-1 p-6">
      <PageHeader
        title={config.title}
        subtitle={config.subtitle}
        action={
          <button className="btn-primary" onClick={openNew}>
            + {t("common.new")}
          </button>
        }
      />
      {searchBar}

      <div className="card overflow-hidden">
        {isLoading ? (
          <Spinner />
        ) : total === 0 && !emptyMessage ? (
          <EmptyState message={`No ${config.title.toLowerCase()} yet.`} />
        ) : filtered.length === 0 ? (
          <EmptyState message={emptyMessage || t("common.noRecords")} />
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
              <tr>
                {config.columns.map((c) => (
                  <th key={c.key} className="px-4 py-3">
                    {c.label}
                  </th>
                ))}
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map((row) => (
                <tr key={row.id} className="hover:bg-gray-50">
                  {config.columns.map((c) => (
                    <td key={c.key} className="px-4 py-3">
                      {cellValue(row, c)}
                    </td>
                  ))}
                  <td className="px-4 py-3 text-right">
                    <button className="mr-3 text-brand hover:underline" onClick={() => openEdit(row)}>
                      Edit
                    </button>
                    <button
                      className="text-red-600 hover:underline"
                      onClick={() => {
                        if (confirm(t("common.deleteConfirm"))) remove.mutate(row.id);
                      }}
                    >
                      {t("common.delete")}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title={form.id ? `Edit ${config.title}` : `New ${config.title}`}>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            save.mutate(buildPayload(config.fields, form));
          }}
        >
          {error && <ErrorBox message={error} />}
          {config.fields.map((field) => (
            <div key={field.key}>
              <label className="label">{field.label}</label>
              {field.type === "boolean" ? (
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={!!form[field.key]}
                    onChange={(e) => setForm({ ...form, [field.key]: e.target.checked })}
                  />
                  Enabled
                </label>
              ) : field.type === "select" ? (
                <select
                  className="input"
                  value={form[field.key] ?? ""}
                  onChange={(e) => setForm({ ...form, [field.key]: e.target.value })}
                >
                  {field.options?.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              ) : field.type === "relation" ? (
                <RelationSelect
                  field={field}
                  value={form[field.key]}
                  onChange={(v) => setForm({ ...form, [field.key]: v })}
                />
              ) : (
                <input
                  className="input"
                  type={field.type === "number" ? "number" : "text"}
                  value={form[field.key] ?? ""}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      [field.key]: field.type === "number" ? Number(e.target.value) : e.target.value,
                    })
                  }
                />
              )}
            </div>
          ))}
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-secondary" onClick={() => setOpen(false)}>
              {t("common.cancel")}
            </button>
            <button type="submit" className="btn-primary" disabled={save.isPending}>
              {save.isPending ? t("common.saving") : t("common.save")}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
