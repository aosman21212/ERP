"use client";

import Link from "next/link";

export function ReportBreadcrumb({ current }: { current: string }) {
  return (
    <nav className="mb-4 text-sm text-gray-500">
      <Link href="/accounting/dashboard" className="hover:text-brand">
        Accounting
      </Link>
      <span className="mx-2">›</span>
      <Link href="/accounting/reports" className="hover:text-brand">
        Reports
      </Link>
      <span className="mx-2">›</span>
      <span className="text-gray-800">{current}</span>
    </nav>
  );
}
