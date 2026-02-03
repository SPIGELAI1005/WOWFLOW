"use client";

import { useEffect, useMemo, useState } from "react";

export type ProjectFilterValue = "ALL" | string;

const STORAGE_KEY = "cofe-project-filter";

export function useProjectFilter(): [ProjectFilterValue, (v: ProjectFilterValue) => void] {
  const [value, setValue] = useState<ProjectFilterValue>("ALL");

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) setValue(saved);
  }, []);

  const setAndPersist = (v: ProjectFilterValue) => {
    setValue(v);
    localStorage.setItem(STORAGE_KEY, v);
  };

  return [value, setAndPersist];
}

export function ProjectFilter({
  projects,
  value,
  onChange,
  disabledReason,
}: {
  projects: string[];
  value: ProjectFilterValue;
  onChange: (v: ProjectFilterValue) => void;
  disabledReason?: string;
}) {
  const sorted = useMemo(
    () => [...new Set(projects.filter(Boolean))].sort((a, b) => a.localeCompare(b)),
    [projects]
  );

  const disabled = Boolean(disabledReason);

  return (
    <div className="tabs" style={{ gap: 6 }} title={disabledReason}>
      <button
        type="button"
        className={`chip ${value === "ALL" ? "chipActive" : ""}`}
        onClick={() => onChange("ALL")}
      >
        All
      </button>
      {sorted.map((p) => {
        const hue = hashHue(p);
        return (
          <button
            key={p}
            type="button"
            className={`chip ${value === p ? "chipActive" : ""}`}
            onClick={() => onChange(p)}
            disabled={disabled}
            style={{
              ...(disabled ? { opacity: 0.6, cursor: "not-allowed" as const } : null),
              // @ts-expect-error CSS var
              "--chip-hue": hue,
            }}
          >
            {p}
          </button>
        );
      })}
    </div>
  );
}

function hashHue(input: string): number {
  // Simple deterministic hash -> hue 0-359
  let h = 0;
  for (let i = 0; i < input.length; i++) {
    h = (h * 31 + input.charCodeAt(i)) >>> 0;
  }
  return h % 360;
}
