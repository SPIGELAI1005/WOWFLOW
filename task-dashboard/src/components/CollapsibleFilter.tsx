"use client";

import { ReactNode, useState } from "react";
import { getStorageItem, setStorageItem } from "@/lib/storage";

const STORAGE_KEY = "wowflow-filter-panel-open";
const LEGACY_STORAGE_KEYS = ["cofe-filter-panel-open"];

interface CollapsibleFilterProps {
  children: ReactNode;
  label?: string;
  title?: string;
}

export function CollapsibleFilter({
  children,
  label = "Filter",
  title = "Search & filters",
}: CollapsibleFilterProps) {
  const [isOpen, setIsOpen] = useState(() => {
    const saved = getStorageItem([STORAGE_KEY, ...LEGACY_STORAGE_KEYS]);
    return saved !== null ? saved === "true" : true;
  });

  function toggle() {
    const next = !isOpen;
    setIsOpen(next);
    setStorageItem(STORAGE_KEY, String(next), LEGACY_STORAGE_KEYS);
  }

  return (
    <aside
      className={`filterPanel ${isOpen ? "filterPanelOpen" : "filterPanelClosed"}`}
      aria-label={title}
    >
      <button
        type="button"
        className="filterPanelToggle"
        onClick={toggle}
        aria-expanded={isOpen}
        aria-label={isOpen ? "Collapse filter panel" : "Expand filter panel"}
        title={isOpen ? "Collapse filter" : "Show filter"}
      >
        <span className="filterPanelToggleIcon" aria-hidden>
          {isOpen ? "›" : "‹"}
        </span>
        <span className="filterPanelToggleLabel">{label}</span>
      </button>
      <div className="filterPanelContent">
        <div className="filterPanelInner">
          <p className="filterPanelTitle">{title}</p>
          {children}
        </div>
      </div>
    </aside>
  );
}
