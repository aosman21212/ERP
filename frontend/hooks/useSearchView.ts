"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  FilterRule,
  SearchFavorite,
  SearchViewConfig,
  SearchViewState,
  parseFilterParam,
  ruleLabel,
} from "@/lib/search-view";

const FAV_PREFIX = "erp:fav:";

function favKey(viewId: string) {
  return `${FAV_PREFIX}${viewId}`;
}

export function loadFavorites(viewId: string): SearchFavorite[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(favKey(viewId));
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveFavorites(viewId: string, favorites: SearchFavorite[]) {
  localStorage.setItem(favKey(viewId), JSON.stringify(favorites));
}

function stateFromParams(params: URLSearchParams): SearchViewState {
  return {
    search: params.get("q") || params.get("search") || "",
    rules: parseFilterParam(params.get("filter")),
    groupBy: params.get("groupBy") || "",
  };
}

function paramsFromState(state: SearchViewState): URLSearchParams {
  const p = new URLSearchParams();
  if (state.search.trim()) p.set("q", state.search.trim());
  if (state.rules.length) p.set("filter", JSON.stringify(state.rules));
  if (state.groupBy) p.set("groupBy", state.groupBy);
  return p;
}

export function useSearchView(config: SearchViewConfig, syncUrl = true) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [state, setState] = useState<SearchViewState>(() =>
    syncUrl ? stateFromParams(searchParams) : { search: "", rules: [], groupBy: "" }
  );
  const [favorites, setFavorites] = useState<SearchFavorite[]>([]);
  const [favOpen, setFavOpen] = useState(false);

  useEffect(() => {
    setFavorites(loadFavorites(config.id));
  }, [config.id]);

  useEffect(() => {
    if (!syncUrl) return;
    setState(stateFromParams(searchParams));
  }, [searchParams, syncUrl]);

  const pushState = useCallback(
    (next: SearchViewState) => {
      setState(next);
      if (!syncUrl) return;
      const qs = paramsFromState(next).toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router, syncUrl]
  );

  const setSearch = useCallback(
    (search: string) => pushState({ ...state, search }),
    [pushState, state]
  );

  const addRules = useCallback(
    (rules: FilterRule[]) => {
      pushState({ ...state, rules: [...state.rules, ...rules] });
    },
    [pushState, state]
  );

  const removeRule = useCallback(
    (index: number) => {
      pushState({ ...state, rules: state.rules.filter((_, i) => i !== index) });
    },
    [pushState, state]
  );

  const setGroupBy = useCallback(
    (groupBy: string) => pushState({ ...state, groupBy }),
    [pushState, state]
  );

  const clearAll = useCallback(() => {
    pushState({ search: "", rules: [], groupBy: "" });
  }, [pushState]);

  const applyPreset = useCallback(
    (rules: FilterRule[]) => addRules(rules),
    [addRules]
  );

  const saveFavorite = useCallback(
    (name: string) => {
      const fav: SearchFavorite = {
        name,
        search: state.search,
        rules: state.rules,
        groupBy: state.groupBy,
      };
      const next = [...favorites.filter((f) => f.name !== name), fav];
      setFavorites(next);
      saveFavorites(config.id, next);
    },
    [config.id, favorites, state]
  );

  const loadFavorite = useCallback(
    (fav: SearchFavorite) => {
      pushState({ search: fav.search, rules: fav.rules, groupBy: fav.groupBy });
      setFavOpen(false);
    },
    [pushState]
  );

  const deleteFavorite = useCallback(
    (name: string) => {
      const next = favorites.filter((f) => f.name !== name);
      setFavorites(next);
      saveFavorites(config.id, next);
    },
    [config.id, favorites]
  );

  const chipLabels = useMemo(
    () => state.rules.map((r, i) => ({ index: i, label: ruleLabel(r, config.filterableFields) })),
    [state.rules, config.filterableFields]
  );

  const active = !!state.search.trim() || state.rules.length > 0 || !!state.groupBy;

  return {
    state,
    setSearch,
    addRules,
    removeRule,
    setGroupBy,
    clearAll,
    applyPreset,
    active,
    chipLabels,
    favorites,
    favOpen,
    setFavOpen,
    saveFavorite,
    loadFavorite,
    deleteFavorite,
  };
}
