"use client";

import { ReactNode } from "react";

export default function GroupedTable<T>({
  grouped,
  renderRow,
  colSpan = 1,
}: {
  grouped: { key: string; label: string; rows: T[] }[];
  renderRow: (row: T, index: number) => ReactNode;
  colSpan?: number;
}) {
  let idx = 0;
  return (
    <>
      {grouped.map((group) => (
        <tbody key={group.key || "all"} className="divide-y divide-gray-100">
          {group.label && (
            <tr className="bg-gray-50">
              <td colSpan={colSpan} className="px-4 py-2 text-xs font-semibold uppercase tracking-wide text-gray-600">
                {group.label} ({group.rows.length})
              </td>
            </tr>
          )}
          {group.rows.map((row) => {
            const node = renderRow(row, idx);
            idx += 1;
            return node;
          })}
        </tbody>
      ))}
    </>
  );
}
