export type FilterOperator =
  | "eq"
  | "neq"
  | "gt"
  | "gte"
  | "lt"
  | "lte"
  | "like"
  | "ilike"
  | "in"
  | "is_null"
  | "is_not_null";

export type FilterFieldType = "string" | "number" | "boolean" | "date" | "enum";

export interface FilterRule {
  field: string;
  op: FilterOperator;
  value?: string | number | boolean | string[] | null;
}

export interface FilterPreset {
  label: string;
  rules: FilterRule[];
}

export interface FilterableField {
  key: string;
  label: string;
  type: FilterFieldType;
  options?: string[];
}

export interface GroupByDef {
  field: string;
  label: string;
  /** Optional formatter for group header label */
  formatLabel?: (value: string) => string;
}

export interface SearchViewConfig {
  id: string;
  placeholder?: string;
  /** Dot-path or flat keys used for search + client fallback */
  searchFields: string[];
  filterableFields?: FilterableField[];
  presets?: FilterPreset[];
  groupBy?: GroupByDef[];
}

export interface SearchViewState {
  search: string;
  rules: FilterRule[];
  groupBy: string;
}

export interface SearchFavorite {
  name: string;
  search: string;
  rules: FilterRule[];
  groupBy: string;
}

export interface ListResult<T> {
  items: T[];
  total: number;
  page: number;
  size: number;
  groups?: { key: string; label: string; count: number }[];
}

export const OPERATORS_BY_TYPE: Record<FilterFieldType, { op: FilterOperator; label: string }[]> = {
  string: [
    { op: "eq", label: "is" },
    { op: "neq", label: "is not" },
    { op: "ilike", label: "contains" },
    { op: "like", label: "matches" },
    { op: "is_null", label: "is empty" },
    { op: "is_not_null", label: "is set" },
  ],
  number: [
    { op: "eq", label: "=" },
    { op: "neq", label: "≠" },
    { op: "gt", label: ">" },
    { op: "gte", label: "≥" },
    { op: "lt", label: "<" },
    { op: "lte", label: "≤" },
  ],
  boolean: [{ op: "eq", label: "is" }],
  date: [
    { op: "eq", label: "on" },
    { op: "gte", label: "on or after" },
    { op: "lte", label: "on or before" },
  ],
  enum: [
    { op: "eq", label: "is" },
    { op: "neq", label: "is not" },
    { op: "in", label: "in" },
  ],
};

export function getNestedValue(row: object, path: string): unknown {
  const parts = path.split(".");
  let cur: unknown = row;
  for (const p of parts) {
    if (cur == null || typeof cur !== "object") return undefined;
    cur = (cur as Record<string, unknown>)[p];
  }
  return cur;
}

export function textOf(v: unknown): string {
  if (v == null) return "";
  if (typeof v === "boolean") return v ? "yes" : "no";
  if (typeof v === "object" && v !== null && "name" in v) {
    return String((v as { name?: unknown }).name ?? "");
  }
  return String(v);
}

export function matchesRule(row: Record<string, unknown>, rule: FilterRule): boolean {
  const raw = getNestedValue(row, rule.field);
  const str = textOf(raw).toLowerCase();
  const op = rule.op;

  if (op === "is_null") return raw == null || str === "";
  if (op === "is_not_null") return raw != null && str !== "";

  const val = rule.value;
  if (val == null) return true;

  switch (op) {
    case "eq":
      if (typeof val === "boolean") return Boolean(raw) === val;
      return str === textOf(val).toLowerCase();
    case "neq":
      return str !== textOf(val).toLowerCase();
    case "ilike":
      return str.includes(textOf(val).toLowerCase());
    case "like":
      return str.includes(textOf(val).toLowerCase());
    case "in": {
      const arr = Array.isArray(val) ? val : [val];
      return arr.some((v) => str === textOf(v).toLowerCase());
    }
    case "gt":
    case "gte":
    case "lt":
    case "lte": {
      const n = Number(raw);
      const v = Number(val);
      if (Number.isNaN(n) || Number.isNaN(v)) {
        const d = String(raw ?? "");
        const dv = String(val ?? "");
        if (op === "gt") return d > dv;
        if (op === "gte") return d >= dv;
        if (op === "lt") return d < dv;
        return d <= dv;
      }
      if (op === "gt") return n > v;
      if (op === "gte") return n >= v;
      if (op === "lt") return n < v;
      return n <= v;
    }
    default:
      return true;
  }
}

export function applyClientFilters<T extends object>(
  rows: T[],
  search: string,
  rules: FilterRule[],
  searchFields: string[]
): T[] {
  let list = rows;
  const needle = search.trim().toLowerCase();
  if (needle) {
    list = list.filter((row) =>
      searchFields.some((f) =>
        textOf(getNestedValue(row, f)).toLowerCase().includes(needle)
      )
    );
  }
  for (const rule of rules) {
    list = list.filter((row) => matchesRule(row as Record<string, unknown>, rule));
  }
  return list;
}

export function buildListQueryString(
  state: SearchViewState,
  extra: Record<string, string | undefined> = {}
): string {
  const params = new URLSearchParams();
  if (state.search.trim()) params.set("search", state.search.trim());
  if (state.rules.length) params.set("filter", JSON.stringify(state.rules));
  if (state.groupBy) params.set("groupBy", state.groupBy);
  for (const [k, v] of Object.entries(extra)) {
    if (v) params.set(k, v);
  }
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

export function parseFilterParam(raw: string | null): FilterRule[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function ruleLabel(rule: FilterRule, fields?: FilterableField[]): string {
  const field = fields?.find((f) => f.key === rule.field);
  const fieldLabel = field?.label ?? rule.field;
  const opLabel = OPERATORS_BY_TYPE[field?.type ?? "string"]?.find((o) => o.op === rule.op)?.label ?? rule.op;
  if (rule.op === "is_null") return `${fieldLabel} is empty`;
  if (rule.op === "is_not_null") return `${fieldLabel} is set`;
  const val = Array.isArray(rule.value) ? rule.value.join(", ") : textOf(rule.value);
  return `${fieldLabel} ${opLabel} ${val}`.trim();
}

export function groupRows<T extends object>(
  rows: T[],
  groupBy: string,
  config?: GroupByDef
): { key: string; label: string; rows: T[] }[] {
  if (!groupBy) return [{ key: "", label: "", rows }];
  const map = new Map<string, T[]>();
  for (const row of rows) {
    const raw = getNestedValue(row, groupBy);
    const key = raw == null || textOf(raw) === "" ? "—" : textOf(raw);
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(row);
  }
  return Array.from(map.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, groupRows]) => ({
      key,
      label: config?.formatLabel ? config.formatLabel(key) : `${config?.label ?? groupBy}: ${key}`,
      rows: groupRows,
    }));
}
