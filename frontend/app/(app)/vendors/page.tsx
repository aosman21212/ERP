"use client";

import PartnersListPage from "@/components/PartnersListPage";
import { useT } from "@/lib/i18n/useT";

export default function VendorsPage() {
  const t = useT();
  return (
    <PartnersListPage
      mode="vendor"
      title={t("pages.vendors.title")}
      subtitle={t("pages.vendors.subtitle")}
      newLabel="+ New Vendor"
      defaults={{ customer: false, vendor: true, company: true }}
    />
  );
}
