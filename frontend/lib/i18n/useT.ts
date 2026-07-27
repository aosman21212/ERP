"use client";

import { useI18n } from "@/lib/i18n/I18nProvider";

export function useT() {
  return useI18n().t;
}

export function useLocale() {
  const { locale, setLocale } = useI18n();
  return { locale, setLocale };
}
