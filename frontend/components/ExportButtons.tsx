"use client";

import { useState } from "react";
import { downloadBlob } from "@/lib/download";

type Props = {
  /** Base API path without /export, e.g. /api/reports/balance-sheet */
  exportPath: string;
  /** Extra query params (e.g. budgetId=1) */
  query?: Record<string, string | number | undefined | null>;
  filenameBase?: string;
};

function buildUrl(exportPath: string, format: "xlsx" | "pdf", query?: Props["query"]) {
  const params = new URLSearchParams();
  params.set("format", format);
  if (query) {
    for (const [k, v] of Object.entries(query)) {
      if (v !== undefined && v !== null && v !== "") params.set(k, String(v));
    }
  }
  const sep = exportPath.includes("?") ? "&" : "?";
  return `${exportPath}/export${sep}${params.toString()}`;
}

export function ExportButtons({ exportPath, query, filenameBase = "report" }: Props) {
  const [busy, setBusy] = useState<"xlsx" | "pdf" | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run(format: "xlsx" | "pdf") {
    setError(null);
    setBusy(format);
    try {
      await downloadBlob(buildUrl(exportPath, format, query), `${filenameBase}.${format}`);
    } catch (e: any) {
      setError(e?.message || "Export failed");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="mb-4 flex flex-wrap items-center gap-2">
      <button
        type="button"
        className="btn-secondary text-sm"
        disabled={busy !== null}
        onClick={() => run("xlsx")}
      >
        {busy === "xlsx" ? "Exporting…" : "Export Excel"}
      </button>
      <button
        type="button"
        className="btn-secondary text-sm"
        disabled={busy !== null}
        onClick={() => run("pdf")}
      >
        {busy === "pdf" ? "Exporting…" : "Export PDF"}
      </button>
      {error && <span className="text-sm text-red-600">{error}</span>}
    </div>
  );
}
