"use client";

import { useState } from "react";
import { Modal } from "@/components/ui";
import {
  FilterRule,
  FilterableField,
  FilterOperator,
  OPERATORS_BY_TYPE,
} from "@/lib/search-view";

export default function CustomFilterModal({
  open,
  onClose,
  fields,
  onAdd,
}: {
  open: boolean;
  onClose: () => void;
  fields: FilterableField[];
  onAdd: (rule: FilterRule) => void;
}) {
  const [fieldKey, setFieldKey] = useState(fields[0]?.key ?? "");
  const field = fields.find((f) => f.key === fieldKey) ?? fields[0];
  const ops = field ? OPERATORS_BY_TYPE[field.type] : OPERATORS_BY_TYPE.string;
  const [op, setOp] = useState<FilterOperator>(ops[0]?.op ?? "eq");
  const [value, setValue] = useState("");

  const needsValue = op !== "is_null" && op !== "is_not_null";

  function submit() {
    if (!field) return;
    let parsed: FilterRule["value"] = value;
    if (field.type === "number") parsed = Number(value);
    else if (field.type === "boolean") parsed = value === "true";
    else if (op === "in") parsed = value.split(",").map((s) => s.trim()).filter(Boolean);
    onAdd({ field: field.key, op, value: needsValue ? parsed : null });
    setValue("");
    onClose();
  }

  return (
    <Modal open={open} onClose={onClose} title="Add Custom Filter">
      <div className="space-y-4">
        <div>
          <label className="label">Field</label>
          <select
            className="input"
            value={fieldKey}
            onChange={(e) => {
              setFieldKey(e.target.value);
              const f = fields.find((x) => x.key === e.target.value);
              if (f) setOp(OPERATORS_BY_TYPE[f.type][0]?.op ?? "eq");
            }}
          >
            {fields.map((f) => (
              <option key={f.key} value={f.key}>
                {f.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Operator</label>
          <select className="input" value={op} onChange={(e) => setOp(e.target.value as FilterOperator)}>
            {ops.map((o) => (
              <option key={o.op} value={o.op}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
        {needsValue && (
          <div>
            <label className="label">Value</label>
            {field?.type === "enum" && field.options ? (
              <select className="input" value={value} onChange={(e) => setValue(e.target.value)}>
                <option value="">— Select —</option>
                {field.options.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            ) : field?.type === "boolean" ? (
              <select className="input" value={value} onChange={(e) => setValue(e.target.value)}>
                <option value="true">Yes</option>
                <option value="false">No</option>
              </select>
            ) : (
              <input
                className="input"
                type={field?.type === "number" ? "number" : field?.type === "date" ? "date" : "text"}
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder={op === "in" ? "Comma-separated values" : ""}
              />
            )}
          </div>
        )}
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="btn-primary" onClick={submit} disabled={needsValue && !value && field?.type !== "boolean"}>
            Add Filter
          </button>
        </div>
      </div>
    </Modal>
  );
}
