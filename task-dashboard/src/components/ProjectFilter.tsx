"use client";

import { useMemo, useState } from "react";
import { getStorageItem, setStorageItem } from "@/lib/storage";

export type ProjectFilterValue = "ALL" | string;

const STORAGE_KEY = "wowflow-project-filter";
const LEGACY_STORAGE_KEYS = ["cofe-project-filter"];

export function useProjectFilter(): [ProjectFilterValue, (v: ProjectFilterValue) => void] {
  const [value, setValue] = useState<ProjectFilterValue>(() => {
    return getStorageItem([STORAGE_KEY, ...LEGACY_STORAGE_KEYS]) ?? "ALL";
  });

  const setAndPersist = (v: ProjectFilterValue) => {
    setValue(v);
    setStorageItem(STORAGE_KEY, v, LEGACY_STORAGE_KEYS);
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

  function toTitle(s: string): string {
    return s
      .split(/[-_\s]+/)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
      .join(" ");
  }

  return (
    <div
      className="tabs"
      style={{ gap: 6 }}
      title={disabledReason}
      role="radiogroup"
      aria-label="Project filter"
    >
      <button
        type="button"
        role="radio"
        aria-checked={value === "ALL"}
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
            role="radio"
            aria-checked={value === p}
            className={`chip ${value === p ? "chipActive" : ""}`}
            onClick={() => onChange(p)}
            disabled={disabled}
            style={{
              ...(disabled ? { opacity: 0.6, cursor: "not-allowed" as const } : null),
              // @ts-expect-error CSS var
              "--chip-hue": hue,
            }}
          >
            {toTitle(p)}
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
