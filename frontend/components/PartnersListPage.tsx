"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Partner } from "@/lib/types";
import { EmptyState, ErrorBox, PageHeader, Spinner } from "@/components/ui";
import PartnerForm from "@/components/PartnerForm";
import GroupedTable from "@/components/GroupedTable";
import { useSearchViewList } from "@/hooks/useSearchViewList";
import { partnersSearchView } from "@/lib/search-view-configs";

type Mode = "all" | "customer" | "vendor";

export default function PartnersListPage({
  mode,
  title,
  subtitle,
  newLabel,
  defaults,
}: {
  mode: Mode;
  title: string;
  subtitle: string;
  newLabel: string;
  defaults?: Partial<Partner>;
}) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Partner | null>(null);

  const queryType = mode === "all" ? undefined : mode;
  const { filtered, grouped, searchBar, emptyMessage, isLoading, total, error } = useSearchViewList<Partner>(
    partnersSearchView,
    ["partners", mode],
    "/api/partners",
    queryType ? { type: queryType } : {}
  );

  const remove = useMutation({
    mutationFn: (id: number) => api(`/api/partners/${id}`, { method: "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["partners"] }),
  });

  const errorMessage =
    error instanceof Error ? error.message : error ? String(error) : null;

  return (
    <div>
      <PageHeader
        title={title}
        subtitle={subtitle}
        action={
          <button
            className="btn-primary"
            onClick={() => {
              setEditing(null);
              setOpen(true);
            }}
          >
            {newLabel}
          </button>
        }
      />

      {searchBar}

      {errorMessage && <ErrorBox message={errorMessage} />}

      <div className="card overflow-hidden">
        {isLoading ? (
          <Spinner />
        ) : errorMessage ? (
          <EmptyState message="Could not load records." />
        ) : total === 0 && !emptyMessage ? (
          <EmptyState message={`No ${title.toLowerCase()} yet.`} />
        ) : filtered.length === 0 ? (
          <EmptyState message={emptyMessage || "No records match your filters."} />
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">City</th>
                <th className="px-4 py-3">Tax ID</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <GroupedTable
              grouped={grouped}
              colSpan={7}
              renderRow={(p) => (
                <tr key={p.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium">{p.name}</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {p.company !== false && (
                        <span className="badge bg-gray-100 text-gray-700">Company</span>
                      )}
                      {p.company === false && (
                        <span className="badge bg-gray-100 text-gray-700">Individual</span>
                      )}
                      {p.customer && (
                        <span className="badge bg-blue-100 text-blue-700">Customer</span>
                      )}
                      {p.vendor && (
                        <span className="badge bg-amber-100 text-amber-700">Vendor</span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-gray-600">{p.email || "—"}</td>
                  <td className="px-4 py-3 text-gray-600">{p.phone || p.mobile || "—"}</td>
                  <td className="px-4 py-3 text-gray-600">{p.city || "—"}</td>
                  <td className="px-4 py-3 text-gray-600">{p.vat || "—"}</td>
                  <td className="px-4 py-3 text-right">
                    <button
                      className="mr-3 text-brand hover:underline"
                      onClick={() => {
                        setEditing(p);
                        setOpen(true);
                      }}
                    >
                      Edit
                    </button>
                    <button
                      className="text-red-600 hover:underline"
                      onClick={() => {
                        if (confirm(`Delete ${p.name}?`)) remove.mutate(p.id);
                      }}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              )}
            />
          </table>
        )}
      </div>

      <PartnerForm
        open={open}
        onClose={() => {
          setOpen(false);
          setEditing(null);
        }}
        initial={editing}
        defaults={defaults}
        title={editing ? `Edit ${editing.name}` : newLabel.replace("+ ", "")}
      />
    </div>
  );
}
