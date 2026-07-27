"use client";

import Link from "next/link";
import { TranslatedPageHeader } from "@/components/TranslatedPageHeader";
import { SETTINGS_SECTIONS } from "@/lib/settings-nav";
import { useT } from "@/lib/i18n/useT";

export default function SettingsHomePage() {
  const t = useT();

  return (
    <div className="min-w-0 flex-1 p-6">
      <TranslatedPageHeader
        titleKey="pages.settings.title"
        subtitleKey="pages.settings.subtitle"
      />
      <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
        {SETTINGS_SECTIONS.map((group) => (
          <div key={group.sectionKey} className="card p-5">
            <h2 className="mb-3 font-semibold text-gray-800">{t(group.sectionKey)}</h2>
            <ul className="space-y-1 text-sm">
              {group.items.map((item) => (
                <li key={item.slug}>
                  <Link
                    href={item.external || `/settings/${item.slug}`}
                    className="text-brand hover:underline"
                  >
                    {item.labelKey ? t(item.labelKey) : item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
