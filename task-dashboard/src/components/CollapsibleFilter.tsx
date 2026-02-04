"use client";

import { ReactNode, useEffect, useState } from "react";

const STORAGE_KEY = "cofe-filter-panel-open";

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
  const [isOpen, setIsOpen] = useState(true);

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved !== null) setIsOpen(saved === "true");
  }, []);

  function toggle() {
    const next = !isOpen;
    setIsOpen(next);
    localStorage.setItem(STORAGE_KEY, String(next));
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
