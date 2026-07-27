"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { CompanySettings } from "@/lib/types";
import { ErrorBox, PageHeader, Spinner } from "@/components/ui";
import { useT } from "@/lib/i18n/useT";

export default function DocumentLayoutPage() {
  const t = useT();
  const qc = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const [logoUrl, setLogoUrl] = useState("");
  const [documentPrimaryColor, setDocumentPrimaryColor] = useState("#714B67");
  const [documentFooter, setDocumentFooter] = useState("");
  const [termsUrl, setTermsUrl] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["company-settings"],
    queryFn: () => api<CompanySettings>("/api/company-settings"),
  });

  useEffect(() => {
    if (!data) return;
    setLogoUrl(data.logoUrl || "");
    setDocumentPrimaryColor(data.documentPrimaryColor || "#714B67");
    setDocumentFooter(data.documentFooter || "");
    setTermsUrl(data.termsUrl || "");
  }, [data]);

  const save = useMutation({
    mutationFn: () =>
      api("/api/company-settings", {
        method: "PUT",
        body: JSON.stringify({
          ...data,
          logoUrl,
          documentPrimaryColor,
          documentFooter,
          termsUrl,
        }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["company-settings"] });
      qc.invalidateQueries({ queryKey: ["onboarding"] });
      setError(null);
    },
    onError: (e: any) => setError(e.message),
  });

  return (
    <div>
      <PageHeader
        title={t("pages.settingsDocumentLayout.title")}
        subtitle={t("pages.settingsDocumentLayout.subtitle")}
      />
      {isLoading ? (
        <Spinner />
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="card p-6">
            {error && (
              <div className="mb-4">
                <ErrorBox message={error} />
              </div>
            )}
            <form
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                save.mutate();
              }}
            >
              <div>
                <label className="label">Logo URL</label>
                <input
                  className="input"
                  value={logoUrl}
                  onChange={(e) => setLogoUrl(e.target.value)}
                  placeholder="https://..."
                />
              </div>
              <div>
                <label className="label">Primary Color</label>
                <div className="flex gap-2">
                  <input
                    type="color"
                    className="h-10 w-14 cursor-pointer rounded border"
                    value={documentPrimaryColor}
                    onChange={(e) => setDocumentPrimaryColor(e.target.value)}
                  />
                  <input
                    className="input"
                    value={documentPrimaryColor}
                    onChange={(e) => setDocumentPrimaryColor(e.target.value)}
                  />
                </div>
              </div>
              <div>
                <label className="label">Invoice Footer</label>
                <textarea
                  className="input min-h-[80px]"
                  value={documentFooter}
                  onChange={(e) => setDocumentFooter(e.target.value)}
                  placeholder="Bank account, thank you note…"
                />
              </div>
              <div>
                <label className="label">Terms & Conditions URL</label>
                <input
                  className="input"
                  value={termsUrl}
                  onChange={(e) => setTermsUrl(e.target.value)}
                  placeholder="https://example.com/terms"
                />
              </div>
              <button type="submit" className="btn-primary" disabled={save.isPending}>
                {save.isPending ? "Saving..." : "Save Layout"}
              </button>
            </form>
          </div>

          <div className="card overflow-hidden">
            <div className="px-5 py-4 text-white" style={{ background: documentPrimaryColor }}>
              <div className="text-xs uppercase tracking-wide opacity-80">Preview</div>
              <div className="mt-1 text-lg font-semibold">{data?.companyName || "Your Company"}</div>
            </div>
            <div className="space-y-3 p-5 text-sm">
              {logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={logoUrl} alt="Logo" className="h-12 object-contain" />
              ) : (
                <div className="text-xs text-gray-400">No logo set</div>
              )}
              <div className="rounded border border-dashed border-gray-200 p-4 text-gray-500">
                Invoice lines preview…
              </div>
              {documentFooter && <p className="text-xs text-gray-600">{documentFooter}</p>}
              {termsUrl && (
                <a href={termsUrl} className="text-xs text-brand underline" target="_blank" rel="noreferrer">
                  Terms & Conditions
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
