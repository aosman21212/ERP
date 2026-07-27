import type { Locale } from "@/lib/i18n/locales";
import { localeToBcp47 } from "@/lib/i18n/locales";

export function money(value: number | undefined | null, locale?: Locale): string {
  const n = Number(value ?? 0);
  const bcp = locale ? localeToBcp47(locale) : undefined;
  return n.toLocaleString(bcp, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function formatDate(iso: string | undefined | null, locale?: Locale): string {
  if (!iso) return "";
  const bcp = locale ? localeToBcp47(locale) : undefined;
  try {
    return new Date(iso.length <= 10 ? iso + "T12:00:00" : iso).toLocaleDateString(bcp);
  } catch {
    return iso;
  }
}

const STATE_STYLES: Record<string, string> = {
  DRAFT: "bg-gray-100 text-gray-700",
  CONFIRMED: "bg-blue-100 text-blue-700",
  DONE: "bg-green-100 text-green-700",
  CANCELLED: "bg-red-100 text-red-700",
  POSTED: "bg-green-100 text-green-700",
  PAID: "bg-emerald-100 text-emerald-700",
};

export function stateClass(state: string): string {
  return STATE_STYLES[state] || "bg-gray-100 text-gray-700";
}
