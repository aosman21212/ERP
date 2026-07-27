"use client";

import { PageHeader } from "@/components/ui";
import { useT } from "@/lib/i18n/useT";

export function TranslatedPageHeader({
  titleKey,
  subtitleKey,
  action,
}: {
  titleKey: string;
  subtitleKey?: string;
  action?: React.ReactNode;
}) {
  const t = useT();
  return (
    <PageHeader
      title={t(titleKey)}
      subtitle={subtitleKey ? t(subtitleKey) : undefined}
      action={action}
    />
  );
}
