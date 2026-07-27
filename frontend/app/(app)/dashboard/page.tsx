"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { api } from "@/lib/api";
import { money } from "@/lib/format";
import { Spinner } from "@/components/ui";
import { TranslatedPageHeader } from "@/components/TranslatedPageHeader";
import {
  CustomerInvoice,
  Partner,
  Product,
  PurchaseOrder,
  SaleOrder,
  VendorBill,
} from "@/lib/types";

function useList<T>(key: string, path: string) {
  return useQuery({ queryKey: [key], queryFn: () => api<T[]>(path) });
}

export default function DashboardPage() {
  const orders = useList<SaleOrder>("sale-orders", "/api/sale-orders");
  const invoices = useList<CustomerInvoice>("customer-invoices", "/api/customer-invoices");
  const pos = useList<PurchaseOrder>("purchase-orders", "/api/purchase-orders");
  const bills = useList<VendorBill>("vendor-bills", "/api/vendor-bills");
  const partners = useList<Partner>("partners", "/api/partners");
  const products = useList<Product>("products", "/api/products");

  if (orders.isLoading || invoices.isLoading || pos.isLoading || bills.isLoading) {
    return <Spinner />;
  }

  const salesTotal = (invoices.data || [])
    .filter((i) => i.state !== "DRAFT")
    .reduce((s, i) => s + Number(i.amountTotal), 0);
  const purchaseTotal = (bills.data || [])
    .filter((b) => b.state !== "DRAFT")
    .reduce((s, b) => s + Number(b.amountTotal), 0);

  const cards = [
    { label: "Sale Orders", value: orders.data?.length ?? 0, href: "/sales" },
    { label: "Purchase Orders", value: pos.data?.length ?? 0, href: "/purchase" },
    { label: "Partners", value: partners.data?.length ?? 0, href: "/partners" },
    { label: "Products", value: products.data?.length ?? 0, href: "/products" },
  ];

  return (
    <div>
      <TranslatedPageHeader titleKey="pages.dashboard.title" subtitleKey="pages.dashboard.subtitle" />

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
          <Link key={c.label} href={c.href} className="card p-5 transition hover:shadow-md">
            <div className="text-sm text-gray-500">{c.label}</div>
            <div className="mt-2 text-3xl font-semibold text-gray-900">{c.value}</div>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="card p-6">
          <div className="text-sm text-gray-500">Invoiced Revenue (posted)</div>
          <div className="mt-2 text-3xl font-semibold text-green-600">
            {money(salesTotal)}
          </div>
          <div className="mt-1 text-xs text-gray-400">
            {(invoices.data || []).length} customer invoices
          </div>
        </div>
        <div className="card p-6">
          <div className="text-sm text-gray-500">Billed Expenses (posted)</div>
          <div className="mt-2 text-3xl font-semibold text-red-600">
            {money(purchaseTotal)}
          </div>
          <div className="mt-1 text-xs text-gray-400">
            {(bills.data || []).length} vendor bills
          </div>
        </div>
      </div>
    </div>
  );
}
