"use client";

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import {
  SearchViewConfig,
  SearchViewState,
  ListResult,
  applyClientFilters,
  buildListQueryString,
  groupRows,
} from "@/lib/search-view";

function isListResult<T>(data: unknown): data is ListResult<T> {
  return !!data && typeof data === "object" && "items" in data && Array.isArray((data as ListResult<T>).items);
}

export function useListQuery<T extends object>(
  queryKeyBase: string[],
  apiPath: string,
  config: SearchViewConfig,
  state: SearchViewState,
  extraParams: Record<string, string | undefined> = {}
) {
  const qs = buildListQueryString(state, extraParams);
  const queryKey = [...queryKeyBase, state.search, state.rules, state.groupBy, extraParams];

  const { data, isLoading, error } = useQuery({
    queryKey,
    queryFn: async () => {
      const res = await api<ListResult<T> | T[]>(`${apiPath}${qs}`);
      return res;
    },
  });

  const { items, total, grouped, emptyMessage } = useMemo(() => {
    let rows: T[] = [];
    let totalCount = 0;

    if (isListResult<T>(data)) {
      rows = data.items as T[];
      totalCount = data.total ?? rows.length;
    } else if (Array.isArray(data)) {
      rows = data as T[];
      totalCount = rows.length;
      // Client fallback when backend returns unfiltered array
      rows = applyClientFilters(rows, state.search, state.rules, config.searchFields) as T[];
      totalCount = rows.length;
    }

    const groupDef = config.groupBy?.find((g) => g.field === state.groupBy);
    const grouped = state.groupBy
      ? groupRows(rows, state.groupBy, groupDef)
      : [{ key: "", label: "", rows }];

    const emptyMessage =
      (Array.isArray(data) ? (data as T[]).length : totalCount) > 0 && rows.length === 0
        ? "No records match your filters."
        : undefined;

    return { items: rows, total: totalCount, grouped, emptyMessage };
  }, [data, state, config]);

  return { items, total, grouped, isLoading, error, emptyMessage };
}
