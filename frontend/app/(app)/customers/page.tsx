"use client";

import PartnersListPage from "@/components/PartnersListPage";
import { useT } from "@/lib/i18n/useT";

export default function CustomersPage() {
  const t = useT();
  return (
    <PartnersListPage
      mode="customer"
      title={t("pages.customers.title")}
      subtitle={t("pages.customers.subtitle")}
      newLabel="+ New Customer"
      defaults={{ customer: true, vendor: false, company: true }}
    />
  );
}
