"use client";

import { api } from "@/lib/api";
import { AnalyticLine } from "@/lib/types";
import { money } from "@/lib/format";
import { EmptyState, Spinner } from "@/components/ui";
import { TranslatedPageHeader } from "@/components/TranslatedPageHeader";
import GroupedTable from "@/components/GroupedTable";
import { useSearchViewList } from "@/hooks/useSearchViewList";
import { analyticItemsSearchView } from "@/lib/search-view-configs";

export default function AnalyticItemsPage() {
  const { filtered, grouped, searchBar, emptyMessage, isLoading, total } = useSearchViewList<AnalyticLine>(
    analyticItemsSearchView,
    ["analytic-lines"],
    "/api/analytic-lines"
  );

  return (
    <div>
      <TranslatedPageHeader titleKey="pages.analyticItems.title" subtitleKey="pages.analyticItems.subtitle" />
      {searchBar}
      <div className="card overflow-hidden">
        {isLoading ? <Spinner /> : total === 0 && !emptyMessage ? <EmptyState message="No analytic items yet." /> : filtered.length === 0 ? (
          <EmptyState message={emptyMessage || "No records match your filters."} />
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
              <tr><th className="px-4 py-3">Journal Line</th><th className="px-4 py-3">Analytic Account</th><th className="px-4 py-3 text-right">Amount</th></tr>
            </thead>
            <GroupedTable
              grouped={grouped}
              colSpan={3}
              renderRow={(l) => (
                <tr key={l.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">#{l.journalEntryLineId}</td>
                  <td className="px-4 py-3">{l.analyticAccount?.name || l.analyticAccountId}</td>
                  <td className="px-4 py-3 text-right">{money(l.amount)}</td>
                </tr>
              )}
            />
          </table>
        )}
      </div>
    </div>
  );
}
