export const LOCALES = ["en", "ar"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_STORAGE_KEY = "erp_locale";

export function isRtl(locale: Locale): boolean {
  return locale === "ar";
}

export function localeToBcp47(locale: Locale): string {
  return locale === "ar" ? "ar-EG" : "en-US";
}

export function parseLocale(raw: string | null | undefined): Locale {
  if (raw === "ar") return "ar";
  return "en";
}
