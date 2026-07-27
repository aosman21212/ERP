"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { ErrorBox, PageHeader, Spinner } from "@/components/ui";
import { useT } from "@/lib/i18n/useT";

type ResetMode = "TRANSACTIONS" | "ALL";

interface ResetStatus {
  enabled: boolean;
  modes: string[];
}

function statusErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 403) {
      return "Admin access required. Log in as admin to reset data.";
    }
    if (error.status === 404) {
      return "Reset API not found. Rebuild the backend with ERP_DEV_RESET_ENABLED=true and restart Docker.";
    }
    return error.message;
  }
  return "Cannot reach the reset API. Check that the backend is running.";
}

export default function DangerZonePage() {
  const t = useT();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [mode, setMode] = useState<ResetMode>("TRANSACTIONS");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);

  const isAdmin = user?.roles?.includes("ADMIN") ?? false;

  const status = useQuery({
    queryKey: ["reset-data-status"],
    queryFn: () => api<ResetStatus>("/api/admin/reset-data/status"),
    retry: false,
  });

  const reset = useMutation({
    mutationFn: () =>
      api<{ message: string; mode: string }>("/api/admin/reset-data", {
        method: "POST",
        body: JSON.stringify({ mode, confirm }),
      }),
    onSuccess: () => {
      queryClient.clear();
      window.location.href = "/accounting/dashboard";
    },
    onError: (e: unknown) => {
      setError(e instanceof ApiError ? e.message : "Reset failed");
    },
  });

  if (status.isLoading) return <Spinner />;

  if (status.isError || !status.data?.enabled) {
    return (
      <div>
        <PageHeader
          title={t("pages.dangerZone.title")}
          subtitle={t("pages.dangerZone.subtitleUnavailable")}
        />
        <ErrorBox
          message={
            status.isError
              ? statusErrorMessage(status.error)
              : "This feature is disabled. Set ERP_DEV_RESET_ENABLED=true on the backend and restart."
          }
        />
        <Link href="/settings" className="mt-4 inline-block text-sm text-brand hover:underline">
          ← Back to Settings
        </Link>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div>
        <PageHeader
          title={t("pages.dangerZone.title")}
          subtitle={t("pages.dangerZone.subtitleAdminOnly")}
        />
        <ErrorBox message={`Signed in as ${user?.username ?? "unknown"} — admin role required.`} />
        <Link href="/settings" className="mt-4 inline-block text-sm text-brand hover:underline">
          ← Back to Settings
        </Link>
      </div>
    );
  }

  const canSubmit = confirm === "DELETE" && !reset.isPending;

  return (
    <div>
      <PageHeader
        title={t("pages.dangerZone.title")}
        subtitle={t("pages.dangerZone.subtitle")}
      />

      <Link href="/settings" className="mb-6 inline-block text-sm text-brand hover:underline">
        ← Back to Settings
      </Link>

      {error && <ErrorBox message={error} />}

      <div className="card max-w-xl border-red-200 p-6">
        <h2 className="mb-2 font-semibold text-red-700">Danger zone</h2>
        <p className="mb-6 text-sm text-gray-600">
          This cannot be undone. Chart of accounts, journals, taxes, and your admin login are kept.
          Use <strong>Full demo reset</strong> to also clear partners and products.
        </p>

        <fieldset className="mb-6 space-y-3">
          <legend className="mb-2 text-sm font-medium text-gray-700">Reset mode</legend>
          <label className="flex cursor-pointer items-start gap-3 rounded-md border p-3 hover:bg-gray-50">
            <input
              type="radio"
              name="mode"
              value="TRANSACTIONS"
              checked={mode === "TRANSACTIONS"}
              onChange={() => setMode("TRANSACTIONS")}
              className="mt-1"
            />
            <span>
              <span className="block font-medium">Clear transactions</span>
              <span className="text-sm text-gray-500">
                Removes invoices, bills, orders, payments, journal entries, bank data, assets, and
                budgets. Keeps partners, products, and config.
              </span>
            </span>
          </label>
          <label className="flex cursor-pointer items-start gap-3 rounded-md border p-3 hover:bg-gray-50">
            <input
              type="radio"
              name="mode"
              value="ALL"
              checked={mode === "ALL"}
              onChange={() => setMode("ALL")}
              className="mt-1"
            />
            <span>
              <span className="block font-medium">Full demo reset</span>
              <span className="text-sm text-gray-500">
                Clears everything above plus partners, products, and user-created config, then
                re-seeds sample demo data.
              </span>
            </span>
          </label>
        </fieldset>

        <div className="mb-6">
          <label className="label" htmlFor="confirm">
            Type <strong>DELETE</strong> to confirm
          </label>
          <input
            id="confirm"
            className="input mt-1"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            placeholder="DELETE"
            autoComplete="off"
          />
        </div>

        <button
          type="button"
          className="btn-danger"
          disabled={!canSubmit}
          onClick={() => {
            setError(null);
            if (
              window.confirm(
                mode === "ALL"
                  ? "Full demo reset will delete partners, products, and all transactions. Continue?"
                  : "Clear all transactions? Partners and products will remain."
              )
            ) {
              reset.mutate();
            }
          }}
        >
          {reset.isPending ? "Resetting…" : "Reset data"}
        </button>
      </div>
    </div>
  );
}
