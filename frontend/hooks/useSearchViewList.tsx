"use client";

import SearchView from "@/components/SearchView";
import { useListQuery } from "@/hooks/useListQuery";
import { useSearchView } from "@/hooks/useSearchView";
import { SearchViewConfig } from "@/lib/search-view";

/** Combined hook: Odoo-style search bar + list query with client fallback. */
export function useSearchViewList<T extends object>(
  config: SearchViewConfig,
  queryKeyBase: string[],
  apiPath: string,
  extraParams: Record<string, string | undefined> = {},
  syncUrl = true
) {
  const searchView = useSearchView(config, syncUrl);
  const list = useListQuery<T>(queryKeyBase, apiPath, config, searchView.state, extraParams);

  const searchBar = (
    <SearchView
      config={config}
      resultCount={list.items.length}
      totalCount={list.total}
      syncUrl={syncUrl}
      onChange={searchView}
    />
  );

  return {
    ...searchView,
    ...list,
    searchBar,
    filtered: list.items,
  };
}
