"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Account, Journal, JournalEntry, Partner } from "@/lib/types";
import { money } from "@/lib/format";
import { EmptyState, ErrorBox, Modal, PageHeader, Spinner, StateBadge } from "@/components/ui";
import GroupedTable from "@/components/GroupedTable";
import { useSearchViewList } from "@/hooks/useSearchViewList";
import { journalEntriesSearchView } from "@/lib/search-view-configs";
import { useT } from "@/lib/i18n/useT";

type ManualLine = { accountId: string; partnerId: string; label: string; debit: number; credit: number };

const emptyLine = (): ManualLine => ({ accountId: "", partnerId: "", label: "", debit: 0, credit: 0 });

export default function JournalEntriesPage() {
  const t = useT();
  const qc = useQueryClient();
  const [detail, setDetail] = useState<JournalEntry | null>(null);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    journalId: "",
    entryDate: new Date().toISOString().slice(0, 10),
    reference: "",
    lines: [emptyLine(), emptyLine()] as ManualLine[],
  });

  const { filtered, grouped, searchBar, emptyMessage, isLoading, total } = useSearchViewList<JournalEntry>(
    journalEntriesSearchView,
    ["journal-entries"],
    "/api/journal-entries"
  );
  const { data: journals } = useQuery({
    queryKey: ["journals"],
    queryFn: () => api<Journal[]>("/api/journals"),
  });
  const { data: accounts } = useQuery({
    queryKey: ["accounts"],
    queryFn: () => api<Account[]>("/api/accounts"),
  });
  const { data: partners } = useQuery({
    queryKey: ["partners"],
    queryFn: () => api<Partner[]>("/api/partners"),
  });

  const save = useMutation({
    mutationFn: () =>
      api<JournalEntry>("/api/journal-entries/manual", {
        method: "POST",
        body: JSON.stringify({
          journalId: Number(form.journalId),
          entryDate: form.entryDate,
          reference: form.reference || null,
          lines: form.lines
            .filter((l) => l.accountId && (Number(l.debit) > 0 || Number(l.credit) > 0))
            .map((l) => ({
              accountId: Number(l.accountId),
              partnerId: l.partnerId ? Number(l.partnerId) : null,
              label: l.label || null,
              debit: Number(l.debit) || 0,
              credit: Number(l.credit) || 0,
            })),
        }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["journal-entries"] });
      qc.invalidateQueries({ queryKey: ["journal-items"] });
      setOpen(false);
      setError(null);
    },
    onError: (e: any) => setError(e.message),
  });

  function updateLine(idx: number, patch: Partial<ManualLine>) {
    setForm((f) => {
      const lines = [...f.lines];
      lines[idx] = { ...lines[idx], ...patch };
      return { ...f, lines };
    });
  }

  return (
    <div>
      <PageHeader
        title={t("pages.journalEntries.title")}
        subtitle={t("pages.journalEntries.subtitle")}
        action={
          <button
            className="btn-primary"
            onClick={() => {
              setForm({
                journalId: journals?.find((j) => j.type === "GENERAL")?.id?.toString() || "",
                entryDate: new Date().toISOString().slice(0, 10),
                reference: "",
                lines: [emptyLine(), emptyLine()],
              });
              setError(null);
              setOpen(true);
            }}
          >
            + Manual Entry
          </button>
        }
      />

      {searchBar}

      <div className="card overflow-hidden">
        {isLoading ? (
          <Spinner />
        ) : total === 0 && !emptyMessage ? (
          <EmptyState message="No journal entries yet. Post an invoice or bill, or create a manual entry." />
        ) : filtered.length === 0 ? (
          <EmptyState message={emptyMessage || "No records match your filters."} />
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
              <tr>
                <th className="px-4 py-3">Entry</th>
                <th className="px-4 py-3">Journal</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Reference</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <GroupedTable
              grouped={grouped}
              colSpan={5}
              renderRow={(e) => (
                <tr
                  key={e.id}
                  className="cursor-pointer hover:bg-gray-50"
                  onClick={() => setDetail(e)}
                >
                  <td className="px-4 py-3 font-medium text-brand">{e.entryNumber}</td>
                  <td className="px-4 py-3">{e.journalName}</td>
                  <td className="px-4 py-3 text-gray-600">{e.entryDate}</td>
                  <td className="px-4 py-3 text-gray-600">{e.reference}</td>
                  <td className="px-4 py-3">
                    <StateBadge state={e.state} />
                  </td>
                </tr>
              )}
            />
          </table>
        )}
      </div>

      <Modal
        open={!!detail}
        onClose={() => setDetail(null)}
        title={detail?.entryNumber || "Journal Entry"}
        wide
      >
        {detail && (
          <div className="space-y-4">
            <div className="text-sm text-gray-500">
              {detail.journalName} &middot; {detail.entryDate} &middot; {detail.reference}
            </div>
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-3 py-2">Account</th>
                  <th className="px-3 py-2">Partner</th>
                  <th className="px-3 py-2">Label</th>
                  <th className="px-3 py-2 text-right">Debit</th>
                  <th className="px-3 py-2 text-right">Credit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {detail.lines.map((l) => (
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
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t font-semibold">
                  <td className="px-3 py-2" colSpan={3}>
                    Total
                  </td>
                  <td className="px-3 py-2 text-right">
                    {money(detail.lines.reduce((s, l) => s + Number(l.debit), 0))}
                  </td>
                  <td className="px-3 py-2 text-right">
                    {money(detail.lines.reduce((s, l) => s + Number(l.credit), 0))}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </Modal>

      <Modal open={open} onClose={() => setOpen(false)} title={t("pages.journalEntries.manualEntry")} wide>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            save.mutate();
          }}
        >
          {error && <ErrorBox message={error} />}
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="label">Journal</label>
              <select
                className="input"
                required
                value={form.journalId}
                onChange={(e) => setForm({ ...form, journalId: e.target.value })}
              >
                <option value="">Select…</option>
                {(journals || []).map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.code} — {j.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Date</label>
              <input
                className="input"
                type="date"
                required
                value={form.entryDate}
                onChange={(e) => setForm({ ...form, entryDate: e.target.value })}
              />
            </div>
            <div>
              <label className="label">Reference</label>
              <input
                className="input"
                value={form.reference}
                onChange={(e) => setForm({ ...form, reference: e.target.value })}
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-2 py-2">Account</th>
                  <th className="px-2 py-2">Partner</th>
                  <th className="px-2 py-2">Label</th>
                  <th className="px-2 py-2">Debit</th>
                  <th className="px-2 py-2">Credit</th>
                  <th className="px-2 py-2" />
                </tr>
              </thead>
              <tbody>
                {form.lines.map((line, idx) => (
                  <tr key={idx}>
                    <td className="px-2 py-1">
                      <select
                        className="input"
                        value={line.accountId}
                        onChange={(e) => updateLine(idx, { accountId: e.target.value })}
                      >
                        <option value="">—</option>
                        {(accounts || []).map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.code} {a.name}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-2 py-1">
                      <select
                        className="input"
                        value={line.partnerId}
                        onChange={(e) => updateLine(idx, { partnerId: e.target.value })}
                      >
                        <option value="">—</option>
                        {(partners || []).map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-2 py-1">
                      <input
                        className="input"
                        value={line.label}
                        onChange={(e) => updateLine(idx, { label: e.target.value })}
                      />
                    </td>
                    <td className="px-2 py-1">
                      <input
                        className="input"
                        type="number"
                        min={0}
                        step="0.01"
                        value={line.debit}
                        onChange={(e) => updateLine(idx, { debit: Number(e.target.value) })}
                      />
                    </td>
                    <td className="px-2 py-1">
                      <input
                        className="input"
                        type="number"
                        min={0}
                        step="0.01"
                        value={line.credit}
                        onChange={(e) => updateLine(idx, { credit: Number(e.target.value) })}
                      />
                    </td>
                    <td className="px-2 py-1">
                      {form.lines.length > 2 && (
                        <button
                          type="button"
                          className="text-red-600"
                          onClick={() =>
                            setForm((f) => ({ ...f, lines: f.lines.filter((_, i) => i !== idx) }))
                          }
                        >
                          ✕
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <button
            type="button"
            className="btn-secondary text-sm"
            onClick={() => setForm((f) => ({ ...f, lines: [...f.lines, emptyLine()] }))}
          >
            + Add line
          </button>

          <div className="flex justify-end gap-2">
            <button type="button" className="btn-secondary" onClick={() => setOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={save.isPending}>
              {save.isPending ? "Posting..." : "Post Entry"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
