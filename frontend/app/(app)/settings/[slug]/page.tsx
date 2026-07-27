"use client";

import { notFound } from "next/navigation";
import ConfigCrudPage from "@/components/ConfigCrudPage";
import { PageHeader } from "@/components/ui";
import { CONFIG_PAGES, PLACEHOLDER_PAGES } from "@/lib/settings-nav";

export default function SettingsSlugPage({ params }: { params: { slug: string } }) {
  const config = CONFIG_PAGES[params.slug];
  const placeholder = PLACEHOLDER_PAGES[params.slug];

  if (config) {
    return <ConfigCrudPage config={config} slug={params.slug} />;
  }

  if (placeholder) {
    return (
      <div className="min-w-0 flex-1 p-6">
        <PageHeader title={placeholder.title} subtitle={placeholder.description} />
        <div className="card max-w-2xl p-6 text-sm text-gray-600">{placeholder.description}</div>
      </div>
    );
  }

  notFound();
}
