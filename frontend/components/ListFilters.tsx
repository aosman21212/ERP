"use client";

/** @deprecated Use useSearchViewList from @/hooks/useSearchViewList */
export { useSearchViewList as useListFilter } from "@/hooks/useSearchViewList";
export type ListFilterSelect = {
  key: string;
  label: string;
  options: { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
};

export function ListFilters({
  search,
  onSearchChange,
  placeholder = "Search…",
  filters = [],
  resultCount,
  totalCount,
}: {
  search: string;
  onSearchChange: (v: string) => void;
  placeholder?: string;
  filters?: ListFilterSelect[];
  resultCount?: number;
  totalCount?: number;
}) {
  const active = !!search.trim() || filters.some((f) => !!f.value);

  return (
    <div className="mb-4 flex flex-wrap items-end gap-3">
      <div className="min-w-[200px] flex-1">
        <label className="label">Search</label>
        <input
          className="input"
          value={search}
          placeholder={placeholder}
          onChange={(e) => onSearchChange(e.target.value)}
        />
      </div>
      {filters.map((f) => (
        <div key={f.key} className="w-44">
          <label className="label">{f.label}</label>
          <select
            className="input"
            value={f.value}
            onChange={(e) => f.onChange(e.target.value)}
          >
            <option value="">All</option>
            {f.options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
      ))}
      {active && (
        <button
          type="button"
          className="btn-secondary"
          onClick={() => {
            onSearchChange("");
            filters.forEach((f) => f.onChange(""));
          }}
        >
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
  );
}

export type ListFilterDef<T> = {
  key: string;
  label: string;
  options: { value: string; label: string }[];
  /** Equality match against selected option value. */
  accessor?: (row: T) => string | number | boolean | null | undefined;
  /** Custom match when equality is not enough (e.g. boolean flags). */
  match?: (row: T, selected: string) => boolean;
};

export function optionsFromValues(values: (string | null | undefined)[]): { value: string; label: string }[] {
  const uniq = Array.from(
    new Set(values.map((v) => (v == null || v === "" ? null : String(v))).filter(Boolean) as string[])
  ).sort((a, b) => a.localeCompare(b));
  return uniq.map((v) => ({ value: v, label: v }));
}
