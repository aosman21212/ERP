"use client";

export function StatusRibbon({
  steps,
  current,
}: {
  steps: string[];
  current: string;
}) {
  const idx = Math.max(
    0,
    steps.findIndex((s) => s.toUpperCase() === current.toUpperCase())
  );
  return (
    <div className="flex overflow-hidden rounded-md border border-gray-200 text-xs font-semibold uppercase tracking-wide">
      {steps.map((s, i) => {
        const active = i === idx;
        const done = i < idx;
        return (
          <span
            key={s}
            className={`px-3 py-2 sm:px-4 ${
              active
                ? "bg-sky-100 text-sky-800"
                : done
                  ? "bg-gray-50 text-gray-600"
                  : "bg-white text-gray-400"
            }`}
          >
            {s}
          </span>
        );
      })}
    </div>
  );
}

export function HelpLabel({ children }: { children: React.ReactNode }) {
  return (
    <label className="label flex items-center gap-1">
      {children}
      <span className="cursor-help text-gray-400" title="Help">
        ?
      </span>
    </label>
  );
}

export function FormSectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-400">{children}</h3>
  );
}
