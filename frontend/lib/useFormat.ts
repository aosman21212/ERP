"use client";

import { useCallback } from "react";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { formatDate, money } from "@/lib/format";

export function useFormat() {
  const { locale } = useI18n();
  return {
    locale,
    money: useCallback((value: number | undefined | null) => money(value, locale), [locale]),
    formatDate: useCallback((iso: string | undefined | null) => formatDate(iso, locale), [locale]),
  };
}
