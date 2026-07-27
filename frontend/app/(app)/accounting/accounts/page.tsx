"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { money } from "@/lib/format";
import { Account, AccountGroup, CompanySettings, Journal, Tax } from "@/lib/types";
import { EmptyState, ErrorBox, Modal, PageHeader, Spinner } from "@/components/ui";
import SearchView from "@/components/SearchView";
import GroupedTable from "@/components/GroupedTable";
import { useSearchView } from "@/hooks/useSearchView";
import { useT } from "@/lib/i18n/useT";
import { accountsSearchView } from "@/lib/search-view-configs";
import { applyClientFilters, groupRows } from "@/lib/search-view";

/** Odoo 19 account types (Chart of Accounts doc) */
const TYPES = [
  "Bank and Cash",
  "Credit Card",
  "Current Assets",
  "Non-current Assets",
  "Prepayments",
  "Fixed Assets",
  "Receivable",
  "Current Liabilities",
  "Non-current Liabilities",
  "Payable",
  "Equity",
  "Current Year Earnings",
  "Income",
  "Other Income",
  "Cost of Revenue",
  "Expenses",
  "Depreciation",
  "Other Expenses",
  "Off-Balance Sheet",
];

const empty: Account = {
  id: 0,
  code: "",
  name: "",
  type: "Expenses",
  allowReconciliation: false,
  deprecated: false,
  defaultTaxId: null,
  groupId: null,
};

const TYPE_STYLES: Record<string, string> = {
  "Bank and Cash": "bg-cyan-100 text-cyan-800",
  "Credit Card": "bg-pink-100 text-pink-800",
  "Current Assets": "bg-blue-100 text-blue-700",
  "Non-current Assets": "bg-blue-50 text-blue-800",
  Prepayments: "bg-sky-100 text-sky-800",
  "Fixed Assets": "bg-indigo-100 text-indigo-800",
  Receivable: "bg-teal-100 text-teal-800",
  "Current Liabilities": "bg-amber-100 text-amber-800",
  "Non-current Liabilities": "bg-orange-100 text-orange-800",
  Payable: "bg-yellow-100 text-yellow-800",
  Equity: "bg-purple-100 text-purple-800",
  "Current Year Earnings": "bg-violet-100 text-violet-800",
  Income: "bg-green-100 text-green-800",
  "Other Income": "bg-emerald-100 text-emerald-800",
  "Cost of Revenue": "bg-lime-100 text-lime-800",
  Expenses: "bg-red-100 text-red-700",
  Depreciation: "bg-rose-100 text-rose-800",
  "Other Expenses": "bg-red-50 text-red-600",
  "Off-Balance Sheet": "bg-gray-100 text-gray-600",
};

type SortKey = "code" | "name" | "type" | "balance";

export default function AccountsPage() {
  const t = useT();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [openingOpen, setOpeningOpen] = useState(false);
  const [form, setForm] = useState<Account>(empty);
  const [error, setError] = useState<string | null>(null);
  const [openingAccountId, setOpeningAccountId] = useState("");
  const [openingDebit, setOpeningDebit] = useState("0");
  const [openingCredit, setOpeningCredit] = useState("0");
  const [sortKey, setSortKey] = useState<SortKey>("code");
  const [sortAsc, setSortAsc] = useState(true);

  const { data, isLoading } = useQuery({
    queryKey: ["accounts"],
    queryFn: () => api<Account[]>("/api/accounts"),
  });
  const { data: journals } = useQuery({
    queryKey: ["journals"],
    queryFn: () => api<Journal[]>("/api/journals"),
  });
  const { data: settings } = useQuery({
    queryKey: ["company-settings"],
    queryFn: () => api<CompanySettings>("/api/company-settings"),
  });
  const { data: taxes } = useQuery({
    queryKey: ["taxes"],
    queryFn: () => api<Tax[]>("/api/taxes"),
  });
  const { data: groups } = useQuery({
    queryKey: ["account-groups"],
    queryFn: () => api<AccountGroup[]>("/api/config/account-groups"),
  });

  const save = useMutation({
    mutationFn: (a: Account) =>
      a.id
        ? api<Account>(`/api/accounts/${a.id}`, { method: "PUT", body: JSON.stringify(a) })
        : api<Account>("/api/accounts", { method: "POST", body: JSON.stringify(a) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["accounts"] });
      qc.invalidateQueries({ queryKey: ["onboarding"] });
      setOpen(false);
    },
    onError: (e: any) => setError(e.message),
  });

  const toggleReconcile = useMutation({
    mutationFn: ({ id, enabled }: { id: number; enabled: boolean }) =>
      api<Account>(`/api/accounts/${id}/reconcile`, {
        method: "PATCH",
        body: JSON.stringify({ allowReconciliation: enabled }),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["accounts"] }),
    onError: (e: any) => alert(e.message),
  });

  const remove = useMutation({
    mutationFn: (id: number) => api(`/api/accounts/${id}`, { method: "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["accounts"] }),
    onError: (e: any) => alert(e.message),
  });

  const postOpening = useMutation({
    mutationFn: async () => {
      const gen = (journals || []).find((j) => j.type === "GENERAL") || (journals || [])[0];
      const equity = (data || []).find((a) => a.code === "301000");
      const account = (data || []).find((a) => String(a.id) === openingAccountId);
      if (!gen || !equity || !account) throw new Error("Missing journal, capital account, or selected account");
      const debit = Number(openingDebit) || 0;
      const credit = Number(openingCredit) || 0;
      if (debit <= 0 && credit <= 0) throw new Error("Enter a debit or credit opening balance");
      if (debit > 0 && credit > 0) throw new Error("Use either debit or credit, not both");
      const amount = debit > 0 ? debit : credit;
      const lines =
        debit > 0
          ? [
              { accountId: account.id, label: "Opening balance", debit: amount, credit: 0 },
              { accountId: equity.id, label: "Opening balance offset", debit: 0, credit: amount },
            ]
          : [
              { accountId: equity.id, label: "Opening balance offset", debit: amount, credit: 0 },
              { accountId: account.id, label: "Opening balance", debit: 0, credit: amount },
            ];
      await api("/api/journal-entries/manual", {
        method: "POST",
        body: JSON.stringify({
          journalId: gen.id,
          entryDate: new Date().toISOString().slice(0, 10),
          reference: "Opening balances",
          lines,
        }),
      });
      await api("/api/company-settings", {
        method: "PUT",
        body: JSON.stringify({ ...settings, openingBalancesSet: true }),
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["journal-entries"] });
      qc.invalidateQueries({ queryKey: ["company-settings"] });
      qc.invalidateQueries({ queryKey: ["onboarding"] });
      qc.invalidateQueries({ queryKey: ["accounts"] });
      setOpeningOpen(false);
      setOpeningDebit("0");
      setOpeningCredit("0");
      setError(null);
    },
    onError: (e: any) => setError(e.message),
  });

  const sorted = useMemo(() => {
    const list = [...(data || [])];
    list.sort((a, b) => {
      let cmp = 0;
      if (sortKey === "code") cmp = a.code.localeCompare(b.code, undefined, { numeric: true });
      else if (sortKey === "name") cmp = a.name.localeCompare(b.name);
      else if (sortKey === "type") cmp = a.type.localeCompare(b.type);
      else cmp = Number(a.balance || 0) - Number(b.balance || 0);
      return sortAsc ? cmp : -cmp;
    });
    return list;
  }, [data, sortKey, sortAsc]);

  const searchView = useSearchView(accountsSearchView);
  const filtered = useMemo(() => {
    return applyClientFilters(
      sorted as unknown as Record<string, unknown>[],
      searchView.state.search,
      searchView.state.rules,
      accountsSearchView.searchFields
    ) as unknown as Account[];
  }, [sorted, searchView.state]);
  const grouped = useMemo(() => {
    const groupDef = accountsSearchView.groupBy?.find((g) => g.field === searchView.state.groupBy);
    return searchView.state.groupBy
      ? groupRows(filtered as unknown as Record<string, unknown>[], searchView.state.groupBy, groupDef)
      : [{ key: "", label: "", rows: filtered as unknown as Record<string, unknown>[] }];
  }, [filtered, searchView.state.groupBy]);
  const emptyMessage =
    sorted.length > 0 && filtered.length === 0 ? "No records match your filters." : undefined;
  const searchBar = (
    <SearchView
      config={accountsSearchView}
      resultCount={filtered.length}
      totalCount={sorted.length}
      onChange={searchView}
    />
  );

  function openSetup(a: Account) {
    setForm({
      ...a,
      allowReconciliation: a.allowReconciliation ?? false,
      deprecated: a.deprecated ?? false,
      defaultTaxId: a.defaultTaxId ?? null,
      groupId: a.groupId ?? null,
    });
    setError(null);
    setOpen(true);
  }

  function onTypeChange(type: string) {
    const reconcileTypes = ["Receivable", "Payable", "Bank and Cash", "Credit Card"];
    setForm((f) => ({
      ...f,
      type,
      allowReconciliation: reconcileTypes.includes(type) ? true : f.allowReconciliation,
    }));
  }

  return (
    <div>
      <PageHeader
        title={t("pages.accounts.title")}
        subtitle={t("pages.accounts.subtitle")}
        action={
          <div className="flex gap-2">
            <button
              className="btn-secondary"
              onClick={() => {
                setError(null);
                setOpeningOpen(true);
              }}
            >
              Opening Balances
            </button>
            <button
              className="btn-primary"
              onClick={() => {
                setForm(empty);
                setError(null);
                setOpen(true);
              }}
            >
              + New Account
            </button>
          </div>
        }
      />

      {settings?.openingBalancesSet && (
        <div className="mb-4 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          Opening balances have been recorded.
        </div>
      )}

      <div className="mb-4 flex flex-wrap items-end gap-3">
        <div className="min-w-[200px] flex-1">{searchBar}</div>
        <div className="w-40">
          <label className="label">Sort by</label>
          <select
            className="input"
            value={sortKey}
            onChange={(e) => setSortKey(e.target.value as SortKey)}
          >
            <option value="code">Code</option>
            <option value="name">Account Name</option>
            <option value="type">Type</option>
            <option value="balance">Balance</option>
          </select>
        </div>
        <button
          type="button"
          className="btn-secondary mb-0.5"
          onClick={() => setSortAsc((v) => !v)}
        >
          {sortAsc ? "Asc ↑" : "Desc ↓"}
        </button>
      </div>

      <div className="card overflow-hidden">
        {isLoading ? (
          <Spinner />
        ) : sorted.length === 0 ? (
          <EmptyState message="No accounts." />
        ) : filtered.length === 0 ? (
          <EmptyState message={emptyMessage || "No records match your filters."} />
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Account Name</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Group</th>
                <th className="px-4 py-3 text-right">Balance</th>
                <th className="px-4 py-3 text-center">Reconcile</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <GroupedTable
              grouped={grouped}
              colSpan={7}
              renderRow={(row) => {
                const a = row as unknown as Account;
                return (
                <tr
                  key={a.id}
                  className={`hover:bg-gray-50 ${a.deprecated ? "opacity-50" : ""}`}
                >
                  <td className="px-4 py-3 font-mono">{a.code}</td>
                  <td className="px-4 py-3 font-medium">
                    {a.name}
                    {a.deprecated && (
                      <span className="ml-2 badge bg-gray-200 text-gray-600">Deprecated</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`badge ${TYPE_STYLES[a.type] || "bg-gray-100 text-gray-700"}`}>
                      {a.type}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-600">{a.groupName || "—"}</td>
                  <td className="px-4 py-3 text-right font-mono">
                    {a.balance && Number(a.balance) !== 0 ? money(a.balance) : "—"}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <input
                      type="checkbox"
                      checked={!!a.allowReconciliation}
                      title="Allow reconciliation"
                      onChange={(e) =>
                        toggleReconcile.mutate({ id: a.id, enabled: e.target.checked })
                      }
                    />
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <Link
                      href={`/accounting/journal-items?accountId=${a.id}`}
                      className="mr-3 text-brand hover:underline"
                    >
                      View
                    </Link>
                    <button
                      className="mr-3 text-brand hover:underline"
                      onClick={() => openSetup(a)}
                    >
                      Setup
                    </button>
                    {!a.hasTransactions && (
                      <button
                        className="text-red-600 hover:underline"
                        onClick={() => {
                          if (confirm(`Delete account ${a.code}?`)) remove.mutate(a.id);
                        }}
                      >
                        Delete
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

      <Modal open={openingOpen} onClose={() => setOpeningOpen(false)} title="Set Opening Balance">
        {error && (
          <div className="mb-3">
            <ErrorBox message={error} />
          </div>
        )}
        <p className="mb-4 text-sm text-gray-600">
          Posts a miscellaneous entry against Capital (301000), as in Odoo opening balances.
        </p>
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            postOpening.mutate();
          }}
        >
          <div>
            <label className="label">Account</label>
            <select
              className="input"
              value={openingAccountId}
              onChange={(e) => setOpeningAccountId(e.target.value)}
              required
            >
              <option value="">Select…</option>
              {(data || [])
                .filter((a) => a.code !== "301000" && !a.deprecated)
                .map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.code} — {a.name}
                  </option>
                ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Debit</label>
              <input
                type="number"
                step="0.01"
                className="input"
                value={openingDebit}
                onChange={(e) => setOpeningDebit(e.target.value)}
              />
            </div>
            <div>
              <label className="label">Credit</label>
              <input
                type="number"
                step="0.01"
                className="input"
                value={openingCredit}
                onChange={(e) => setOpeningCredit(e.target.value)}
              />
            </div>
          </div>
          <button className="btn-primary" type="submit" disabled={postOpening.isPending}>
            {postOpening.isPending ? "Posting..." : "Post Opening Balance"}
          </button>
        </form>
      </Modal>

      <Modal open={open} onClose={() => setOpen(false)} title={form.id ? "Setup Account" : "New Account"}>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            save.mutate(form);
          }}
        >
          {error && <ErrorBox message={error} />}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Code</label>
              <input
                className="input"
                required
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
              />
            </div>
            <div>
              <label className="label">Type</label>
              <select
                className="input"
                value={form.type}
                onChange={(e) => onTypeChange(e.target.value)}
              >
                {TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="label">Account Name</label>
            <input
              className="input"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Account Group</label>
              <select
                className="input"
                value={form.groupId ?? ""}
                onChange={(e) =>
                  setForm({
                    ...form,
                    groupId: e.target.value ? Number(e.target.value) : null,
                  })
                }
              >
                <option value="">Auto (from code prefix)</option>
                {(groups || []).map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name} ({g.codeStart}–{g.codeEnd})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Default Tax</label>
              <select
                className="input"
                value={form.defaultTaxId ?? ""}
                onChange={(e) =>
                  setForm({
                    ...form,
                    defaultTaxId: e.target.value ? Number(e.target.value) : null,
                  })
                }
              >
                <option value="">None</option>
                {(taxes || []).map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.rate}%)
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex flex-wrap gap-6">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={!!form.allowReconciliation}
                onChange={(e) =>
                  setForm({ ...form, allowReconciliation: e.target.checked })
                }
              />
              Allow reconciliation
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={!!form.deprecated}
                onChange={(e) => setForm({ ...form, deprecated: e.target.checked })}
              />
              Deprecated
            </label>
          </div>
          {form.hasTransactions && (
            <p className="text-sm text-amber-700">
              This account has journal entries and cannot be deleted — use Deprecated to hide it.
            </p>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" className="btn-secondary" onClick={() => setOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={save.isPending}>
              {save.isPending ? "Saving..." : "Save"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
