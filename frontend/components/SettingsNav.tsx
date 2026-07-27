"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SETTINGS_SECTIONS } from "@/lib/settings-nav";
import { useT } from "@/lib/i18n/useT";

export default function SettingsNav() {
  const pathname = usePathname();
  const t = useT();

  return (
    <aside className="w-56 shrink-0 border-r border-gray-200 bg-white p-4">
      <div className="mb-4">
        <Link href="/settings" className="text-lg font-semibold text-gray-900 hover:text-brand">
          {t("pages.settings.title")}
        </Link>
        <p className="text-xs text-gray-500">{t("sections.configuration")}</p>
      </div>
      <nav className="space-y-4 overflow-y-auto text-sm">
        {SETTINGS_SECTIONS.map((group) => (
          <div key={group.sectionKey}>
            <div className="mb-1 text-xs font-semibold uppercase tracking-wider text-gray-400">
              {t(group.sectionKey)}
            </div>
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const href = item.external || `/settings/${item.slug}`;
                const active = item.external
                  ? pathname === item.external
                  : pathname === href || pathname.startsWith(href + "/");
                return (
                  <li key={item.slug}>
                    <Link
                      href={href}
                      className={`block rounded-md px-2 py-1.5 transition ${
                        active ? "bg-brand/10 font-medium text-brand" : "text-gray-600 hover:bg-gray-100"
                      }`}
                    >
                      {item.labelKey ? t(item.labelKey) : item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
    </aside>
  );
}
