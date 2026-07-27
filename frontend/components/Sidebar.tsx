"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import {
  APP_NAV_GROUPS,
  isGroupActive,
  isNavItemActive,
  navGroupStorageKey,
  type NavGroup,
} from "@/lib/app-nav";
import { useLocale, useT } from "@/lib/i18n/useT";
import type { Locale } from "@/lib/i18n/locales";

function Chevron({ open }: { open: boolean }) {
  return (
    <svg
      className={`sidebar-chevron h-4 w-4 shrink-0 transition-transform ${open ? "rotate-90" : ""}`}
      viewBox="0 0 20 20"
      fill="currentColor"
      aria-hidden
    >
      <path
        fillRule="evenodd"
        d="M7.21 14.77a.75.75 0 01.02-1.06L10.94 10 7.23 6.29a.75.75 0 111.06-1.06l4.25 4.25a.75.75 0 010 1.06l-4.25 4.25a.75.75 0 01-1.06 0z"
        clipRule="evenodd"
      />
    </svg>
  );
}

function NavGroupBlock({
  group,
  pathname,
  searchParams,
  open,
  onToggle,
}: {
  group: NavGroup;
  pathname: string;
  searchParams: URLSearchParams;
  open: boolean;
  onToggle: () => void;
}) {
  const t = useT();
  const active = isGroupActive(group, pathname, searchParams);
  const sectionLabel = t(`sections.${group.sectionKey}`);

  return (
    <div>
      <button
        type="button"
        onClick={onToggle}
        className={`flex w-full items-center justify-between rounded-md px-3 py-2 text-xs font-semibold uppercase tracking-wider transition ${
          active ? "text-gray-300" : "text-gray-500 hover:text-gray-400"
        }`}
      >
        <span>{sectionLabel}</span>
        <Chevron open={open} />
      </button>
      {open && (
        <div className="mt-0.5 space-y-0.5 pb-1">
          {group.items.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`block rounded-md px-3 py-2 ps-5 text-sm transition ${
                isNavItemActive(item.href, pathname, searchParams)
                  ? "bg-brand text-white"
                  : "text-gray-300 hover:bg-gray-800"
              }`}
            >
              {t(item.labelKey)}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

function LanguageSwitcher() {
  const t = useT();
  const { locale, setLocale } = useLocale();

  return (
    <div className="mb-3">
      <div className="mb-1 text-xs text-gray-500">{t("language.switchLabel")}</div>
      <div className="flex gap-1">
        {(["en", "ar"] as Locale[]).map((loc) => (
          <button
            key={loc}
            type="button"
            onClick={() => setLocale(loc)}
            className={`flex-1 rounded-md px-2 py-1.5 text-xs font-medium transition ${
              locale === loc ? "bg-brand text-white" : "bg-gray-800 text-gray-300 hover:bg-gray-700"
            }`}
          >
            {t(`language.${loc}`)}
          </button>
        ))}
      </div>
    </div>
  );
}

function SidebarNav() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { user, logout } = useAuth();
  const t = useT();

  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const initial: Record<string, boolean> = {};
    for (const group of APP_NAV_GROUPS) {
      const key = navGroupStorageKey(group.sectionKey);
      const stored = localStorage.getItem(key);
      initial[group.sectionKey] =
        stored !== null ? stored === "true" : (group.defaultOpen ?? false);
    }
    setOpenGroups(initial);
  }, []);

  useEffect(() => {
    setOpenGroups((prev) => {
      const next = { ...prev };
      for (const group of APP_NAV_GROUPS) {
        if (isGroupActive(group, pathname, searchParams)) {
          next[group.sectionKey] = true;
        }
      }
      return next;
    });
  }, [pathname, searchParams]);

  const toggleGroup = useCallback((sectionKey: string) => {
    setOpenGroups((prev) => {
      const next = !prev[sectionKey];
      localStorage.setItem(navGroupStorageKey(sectionKey), String(next));
      return { ...prev, [sectionKey]: next };
    });
  }, []);

  return (
    <aside className="flex w-60 flex-col bg-gray-900 text-gray-200">
      <div className="flex items-center gap-2.5 px-4 py-4">
        <img
          src="/somtech-logo.png"
          alt="SOMTECH"
          className="h-9 w-9 shrink-0 rounded-lg object-cover"
        />
        <span className="text-lg font-semibold tracking-wide text-white">
          {t("common.appName")}
        </span>
      </div>
      <nav className="flex-1 space-y-1 overflow-y-auto px-2 pb-4">
        <Link
          href="/dashboard"
          className={`block rounded-md px-3 py-2 text-sm transition ${
            pathname === "/dashboard"
              ? "bg-brand text-white"
              : "text-gray-300 hover:bg-gray-800"
          }`}
        >
          {t("nav.dashboard")}
        </Link>

        {APP_NAV_GROUPS.map((group) => (
          <NavGroupBlock
            key={group.sectionKey}
            group={group}
            pathname={pathname}
            searchParams={searchParams}
            open={openGroups[group.sectionKey] ?? group.defaultOpen ?? false}
            onToggle={() => toggleGroup(group.sectionKey)}
          />
        ))}
      </nav>
      <div className="border-t border-gray-800 px-4 py-3 text-sm">
        <LanguageSwitcher />
        <div className="mb-2 truncate text-gray-300">{user?.username}</div>
        <button
          onClick={logout}
          className="w-full rounded-md bg-gray-800 px-3 py-2 text-start text-gray-300 hover:bg-gray-700"
        >
          {t("common.signOut")}
        </button>
      </div>
    </aside>
  );
}

export default function Sidebar() {
  return (
    <Suspense fallback={<aside className="w-60 bg-gray-900" />}>
      <SidebarNav />
    </Suspense>
  );
}
