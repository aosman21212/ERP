"use client";

import { useState } from "react";
import CustomFilterModal from "@/components/CustomFilterModal";
import { SearchViewConfig } from "@/lib/search-view";
import { useSearchView } from "@/hooks/useSearchView";
import { useT } from "@/lib/i18n/useT";

export default function SearchView({
  config,
  resultCount,
  totalCount,
  syncUrl = true,
  onChange,
}: {
  config: SearchViewConfig;
  resultCount?: number;
  totalCount?: number;
  syncUrl?: boolean;
  onChange?: ReturnType<typeof useSearchView>;
}) {
  const internal = useSearchView(config, syncUrl);
  const sv = onChange ?? internal;
  const t = useT();

  const [filtersOpen, setFiltersOpen] = useState(false);
  const [groupOpen, setGroupOpen] = useState(false);
  const [customOpen, setCustomOpen] = useState(false);
  const [favName, setFavName] = useState("");

  const fields = config.filterableFields ?? [];

  return (
    <div className="mb-4 space-y-2">
      <div className="flex flex-wrap items-end gap-2">
        <div className="min-w-[200px] flex-1">
          <label className="label">{t("common.search")}</label>
          <input
            className="input"
            value={sv.state.search}
            placeholder={config.placeholder ?? t("search.placeholder")}
            onChange={(e) => sv.setSearch(e.target.value)}
          />
        </div>

        {(config.presets?.length || fields.length > 0) && (
          <div className="relative">
            <label className="label">{t("search.filters")}</label>
            <button type="button" className="btn-secondary" onClick={() => setFiltersOpen((v) => !v)}>
              {t("search.filters")} ▾
            </button>
            {filtersOpen && (
              <div className="absolute left-0 top-full z-20 mt-1 min-w-[200px] rounded-md border border-gray-200 bg-white py-1 shadow-lg">
                {config.presets?.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    className="block w-full px-3 py-2 text-left text-sm hover:bg-gray-50"
                    onClick={() => {
                      sv.applyPreset(p.rules);
                      setFiltersOpen(false);
                    }}
                  >
                    {p.label}
                  </button>
                ))}
                {fields.length > 0 && (
                  <>
                    {config.presets?.length ? <hr className="my-1 border-gray-100" /> : null}
                    <button
                      type="button"
                      className="block w-full px-3 py-2 text-left text-sm text-blue-600 hover:bg-gray-50"
                      onClick={() => {
                        setFiltersOpen(false);
                        setCustomOpen(true);
                      }}
                    >
                      Add Custom Filter…
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        )}

        {config.groupBy && config.groupBy.length > 0 && (
          <div className="relative">
            <label className="label">Group By</label>
            <button type="button" className="btn-secondary" onClick={() => setGroupOpen((v) => !v)}>
              {sv.state.groupBy
                ? config.groupBy.find((g) => g.field === sv.state.groupBy)?.label ?? "Grouped"
                : "Group By"}{" "}
              ▾
            </button>
            {groupOpen && (
              <div className="absolute left-0 top-full z-20 mt-1 min-w-[160px] rounded-md border border-gray-200 bg-white py-1 shadow-lg">
                <button
                  type="button"
                  className="block w-full px-3 py-2 text-left text-sm hover:bg-gray-50"
                  onClick={() => {
                    sv.setGroupBy("");
                    setGroupOpen(false);
                  }}
                >
                  None
                </button>
                {config.groupBy.map((g) => (
                  <button
                    key={g.field}
                    type="button"
                    className="block w-full px-3 py-2 text-left text-sm hover:bg-gray-50"
                    onClick={() => {
                      sv.setGroupBy(g.field);
                      setGroupOpen(false);
                    }}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="relative">
          <label className="label">Favorites</label>
          <button type="button" className="btn-secondary" onClick={() => sv.setFavOpen((v) => !v)}>
            ★
          </button>
          {sv.favOpen && (
            <div className="absolute right-0 top-full z-20 mt-1 w-64 rounded-md border border-gray-200 bg-white p-3 shadow-lg">
              <div className="mb-2 flex gap-1">
                <input
                  className="input flex-1 text-sm"
                  placeholder="Favorite name"
                  value={favName}
                  onChange={(e) => setFavName(e.target.value)}
                />
                <button
                  type="button"
                  className="btn-primary text-sm"
                  disabled={!favName.trim()}
                  onClick={() => {
                    sv.saveFavorite(favName.trim());
                    setFavName("");
                  }}
                >
                  Save
                </button>
              </div>
              {sv.favorites.length === 0 ? (
                <p className="text-xs text-gray-500">No saved filters yet.</p>
              ) : (
                <ul className="max-h-40 space-y-1 overflow-y-auto">
                  {sv.favorites.map((f) => (
                    <li key={f.name} className="flex items-center justify-between gap-2 text-sm">
                      <button type="button" className="truncate text-left hover:text-blue-600" onClick={() => sv.loadFavorite(f)}>
                        {f.name}
                      </button>
                      <button type="button" className="text-xs text-red-600" onClick={() => sv.deleteFavorite(f.name)}>
                        ×
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        {sv.active && (
          <button type="button" className="btn-secondary" onClick={sv.clearAll}>
            Clear
          </button>
        )}

        {typeof resultCount === "number" && typeof totalCount === "number" && totalCount > 0 && (
          <div className="pb-2 text-xs text-gray-500">
            {resultCount === totalCount
              ? `${totalCount} record${totalCount === 1 ? "" : "s"}`
              : `${resultCount} of ${totalCount}`}
          </div>
        )}
      </div>

      {sv.chipLabels.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {sv.chipLabels.map((c) => (
            <span
              key={c.index}
              className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-1 text-xs text-blue-800"
            >
              {c.label}
              <button type="button" className="font-bold hover:text-blue-600" onClick={() => sv.removeRule(c.index)}>
                ×
              </button>
            </span>
          ))}
        </div>
      )}

      {fields.length > 0 && (
        <CustomFilterModal
          open={customOpen}
          onClose={() => setCustomOpen(false)}
          fields={fields}
          onAdd={(rule) => sv.addRules([rule])}
        />
      )}
    </div>
  );
}
