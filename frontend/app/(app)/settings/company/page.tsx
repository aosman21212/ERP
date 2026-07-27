"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { CompanySettings } from "@/lib/types";
import { ErrorBox, PageHeader, Spinner } from "@/components/ui";
import { useT } from "@/lib/i18n/useT";

type PackageOption = { code: string; label: string };

export default function CompanySettingsPage() {
  const t = useT();
  const qc = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const [packCode, setPackCode] = useState("generic");
  const [form, setForm] = useState({
    companyName: "",
    street: "",
    city: "",
    zip: "",
    country: "",
    phone: "",
    email: "",
    website: "",
    vat: "",
    district: "",
    buildingNumber: "",
    plotIdentification: "",
    commercialRegistration: "",
    identificationScheme: "",
  });

  const { data, isLoading } = useQuery({
    queryKey: ["company-settings"],
    queryFn: () => api<CompanySettings>("/api/company-settings"),
  });

  const { data: packages } = useQuery({
    queryKey: ["localization-packages"],
    queryFn: () => api<PackageOption[]>("/api/localization/packages"),
  });

  useEffect(() => {
    if (!data) return;
    setForm({
      companyName: data.companyName || "",
      street: data.street || "",
      city: data.city || "",
      zip: data.zip || "",
      country: data.country || "",
      phone: data.phone || "",
      email: data.email || "",
      website: data.website || "",
      vat: data.vat || "",
      district: data.district || "",
      buildingNumber: data.buildingNumber || "",
      plotIdentification: data.plotIdentification || "",
      commercialRegistration: data.commercialRegistration || "",
      identificationScheme: data.identificationScheme || "",
    });
    setPackCode(data.fiscalLocalizationPackage || "generic");
  }, [data]);

  const save = useMutation({
    mutationFn: () =>
      api("/api/company-settings", {
        method: "PUT",
        body: JSON.stringify({ ...data, ...form }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["company-settings"] });
      qc.invalidateQueries({ queryKey: ["onboarding"] });
      setError(null);
    },
    onError: (e: any) => setError(e.message),
  });

  const applyPack = useMutation({
    mutationFn: () =>
      api<CompanySettings>("/api/localization/apply", {
        method: "POST",
        body: JSON.stringify({ code: packCode }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["company-settings"] });
      qc.invalidateQueries({ queryKey: ["taxes"] });
      qc.invalidateQueries({ queryKey: ["fiscal-positions"] });
      qc.invalidateQueries({ queryKey: ["onboarding"] });
      setError(null);
    },
    onError: (e: any) => setError(e.message),
  });

  function set<K extends keyof typeof form>(key: K, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  return (
    <div>
      <PageHeader
        title={t("pages.settingsCompany.title")}
        subtitle={t("pages.settingsCompany.subtitle")}
      />
      {isLoading ? (
        <Spinner />
      ) : (
        <div className="space-y-6">
          <div className="card max-w-2xl p-6">
            <h2 className="mb-1 text-sm font-semibold uppercase tracking-wide text-gray-500">
              {t("pages.settingsCompany.localizationTitle")}
            </h2>
            <p className="mb-4 text-sm text-gray-500">
              {t("pages.settingsCompany.localizationHint")}
            </p>
            {error && (
              <div className="mb-4">
                <ErrorBox message={error} />
              </div>
            )}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="md:col-span-2">
                <label className="label">{t("pages.settingsCompany.package")}</label>
                <select
                  className="input"
                  value={packCode}
                  onChange={(e) => setPackCode(e.target.value)}
                >
                  {(packages || []).map((p) => (
                    <option key={p.code} value={p.code}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">{t("pages.settingsCompany.currency")}</label>
                <input
                  className="input"
                  value={data?.currencyCode || "—"}
                  disabled
                />
              </div>
              <div className="flex items-end">
                <button
                  type="button"
                  className="btn-primary"
                  disabled={applyPack.isPending}
                  onClick={() => applyPack.mutate()}
                >
                  {applyPack.isPending
                    ? t("pages.settingsCompany.applying")
                    : t("pages.settingsCompany.applyPackage")}
                </button>
              </div>
            </div>
          </div>

          <div className="card max-w-2xl p-6">
            <form
              className="grid grid-cols-1 gap-4 md:grid-cols-2"
              onSubmit={(e) => {
                e.preventDefault();
                save.mutate();
              }}
            >
              <div className="md:col-span-2">
                <label className="label">{t("pages.settingsCompany.companyName")}</label>
                <input
                  className="input"
                  value={form.companyName}
                  onChange={(e) => set("companyName", e.target.value)}
                  required
                  maxLength={63}
                />
              </div>
              <div className="md:col-span-2">
                <label className="label">{t("pages.settingsCompany.street")}</label>
                <input className="input" value={form.street} onChange={(e) => set("street", e.target.value)} />
              </div>
              <div>
                <label className="label">{t("pages.settingsCompany.district")}</label>
                <input className="input" value={form.district} onChange={(e) => set("district", e.target.value)} />
              </div>
              <div>
                <label className="label">{t("pages.settingsCompany.buildingNumber")}</label>
                <input
                  className="input"
                  value={form.buildingNumber}
                  onChange={(e) => set("buildingNumber", e.target.value)}
                />
              </div>
              <div>
                <label className="label">{t("pages.settingsCompany.plotId")}</label>
                <input
                  className="input"
                  value={form.plotIdentification}
                  onChange={(e) => set("plotIdentification", e.target.value)}
                />
              </div>
              <div>
                <label className="label">{t("pages.settingsCompany.city")}</label>
                <input className="input" value={form.city} onChange={(e) => set("city", e.target.value)} />
              </div>
              <div>
                <label className="label">{t("pages.settingsCompany.zip")}</label>
                <input className="input" value={form.zip} onChange={(e) => set("zip", e.target.value)} />
              </div>
              <div>
                <label className="label">{t("pages.settingsCompany.country")}</label>
                <input className="input" value={form.country} onChange={(e) => set("country", e.target.value)} />
              </div>
              <div>
                <label className="label">{t("pages.settingsCompany.vat")}</label>
                <input className="input" value={form.vat} onChange={(e) => set("vat", e.target.value)} />
              </div>
              <div>
                <label className="label">{t("pages.settingsCompany.crn")}</label>
                <input
                  className="input"
                  value={form.commercialRegistration}
                  onChange={(e) => set("commercialRegistration", e.target.value)}
                />
              </div>
              <div>
                <label className="label">{t("pages.settingsCompany.idScheme")}</label>
                <input
                  className="input"
                  value={form.identificationScheme}
                  onChange={(e) => set("identificationScheme", e.target.value)}
                />
              </div>
              <div>
                <label className="label">{t("pages.settingsCompany.phone")}</label>
                <input className="input" value={form.phone} onChange={(e) => set("phone", e.target.value)} />
              </div>
              <div>
                <label className="label">{t("pages.settingsCompany.email")}</label>
                <input
                  type="email"
                  className="input"
                  value={form.email}
                  onChange={(e) => set("email", e.target.value)}
                />
              </div>
              <div className="md:col-span-2">
                <label className="label">{t("pages.settingsCompany.website")}</label>
                <input className="input" value={form.website} onChange={(e) => set("website", e.target.value)} />
              </div>
              <div className="md:col-span-2">
                <button type="submit" className="btn-primary" disabled={save.isPending}>
                  {save.isPending ? t("pages.settingsCompany.saving") : t("pages.settingsCompany.save")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
