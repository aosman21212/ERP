"use client";

import PartnersListPage from "@/components/PartnersListPage";
import { useT } from "@/lib/i18n/useT";

export default function PartnersPage() {
  const t = useT();
  return (
    <PartnersListPage
      mode="all"
      title={t("pages.partners.title")}
      subtitle={t("pages.partners.subtitle")}
      newLabel="+ New Partner"
    />
  );
}
