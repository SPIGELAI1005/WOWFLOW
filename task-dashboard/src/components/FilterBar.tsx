"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useFilter } from "@/context/FilterContext";
import { STATUS_LABEL, STATUSES, type TaskStatus } from "@/lib/types";

function toTitle(s: string): string {
  return s
    .split(/[-_\s]+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(" ");
}

function chipHue(input: string): number {
  let h = 0;
  for (let i = 0; i < input.length; i++) {
    h = (h * 31 + input.charCodeAt(i)) >>> 0;
  }
  return h % 360;
}

interface FilterBarProps {
  totalCount: number;
  visibleCount: number;
  projects: string[];
  tags: string[];
}

export function FilterBar({
  totalCount,
  visibleCount,
  projects,
  tags,
}: FilterBarProps) {
  const {
    filters,
    setSearch,
    toggleProject,
    toggleTag,
    toggleStatus,
    setImportantOnly,
    setUrgentOnly,
    setOverdueOnly,
    setDueSoonOnly,
    setSort,
    resetFilters,
    savedViews,
    lastViewId,
    applySavedView,
    saveCurrentView,
    deleteSavedView,
    setLastView,
  } = useFilter();

  const [searchInput, setSearchInput] = useState(filters.search);
  const [savedViewOpen, setSavedViewOpen] = useState(false);
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [saveName, setSaveName] = useState("");
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setSearchInput(filters.search);
  }, [filters.search]);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setSearch(searchInput);
      debounceRef.current = null;
    }, 300);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [searchInput, setSearch]);

  const hasActiveFilters =
    filters.search.trim() ||
    filters.projects.length > 0 ||
    filters.tags.length > 0 ||
    filters.statuses.length > 0 ||
    filters.importantOnly ||
    filters.urgentOnly ||
    filters.overdueOnly ||
    filters.dueSoonOnly;

  const handleSaveView = useCallback(() => {
    if (saveName.trim()) {
      saveCurrentView(saveName.trim());
      setSaveName("");
      setSaveModalOpen(false);
      setSavedViewOpen(false);
    }
  }, [saveCurrentView, saveName]);

  return (
    <section className="filterBar" aria-label="Search and filters">
      <div className="filterBarRow1">
        <input
          type="search"
          className="filterBarSearch"
          placeholder="Search title & notes…"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          aria-label="Search tasks by title and notes"
        />
        <div className="filterBarSavedWrap">
          <button
            type="button"
            className="filterBarSavedBtn"
            onClick={() => setSavedViewOpen((o) => !o)}
            aria-haspopup="listbox"
            aria-expanded={savedViewOpen}
            aria-label="Saved views"
          >
            {savedViews.find((v) => v.id === lastViewId)?.name ?? "Views"} ▾
          </button>
          {savedViewOpen && (
            <>
              <div
                className="filterBarBackdrop"
                aria-hidden
                onClick={() => {
                  setSavedViewOpen(false);
                  setSaveModalOpen(false);
                }}
              />
              <div className="filterBarDropdown" role="listbox">
                <button
                  type="button"
                  className="filterBarDropdownItem"
                  onClick={() => {
                    setLastView(null);
                    resetFilters();
                    setSavedViewOpen(false);
                  }}
                >
                  All (reset)
                </button>
                {savedViews.map((v) => (
                  <div key={v.id} className="filterBarDropdownItemRow">
                    <button
                      type="button"
                      className="filterBarDropdownItem"
                      onClick={() => {
                        applySavedView(v.id);
                        setSavedViewOpen(false);
                      }}
                    >
                      {v.name}
                    </button>
                    <button
                      type="button"
                      className="filterBarDropdownItemDelete"
                      onClick={() => deleteSavedView(v.id)}
                      aria-label={`Delete view ${v.name}`}
                    >
                      ×
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  className="filterBarDropdownItem filterBarDropdownItemAction"
                  onClick={() => setSaveModalOpen(true)}
                >
                  + Save current view
                </button>
              </div>
            </>
          )}
        </div>
        {saveModalOpen && (
          <>
            <div
              className="filterBarBackdrop"
              aria-hidden
              style={{ zIndex: 15 }}
              onClick={() => {
                setSaveModalOpen(false);
                setSaveName("");
              }}
            />
            <div className="filterBarSaveModal" role="dialog" aria-label="Save view">
            <input
              type="text"
              className="filterBarSaveInput"
              placeholder="View name"
              value={saveName}
              onChange={(e) => setSaveName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleSaveView();
                if (e.key === "Escape") setSaveModalOpen(false);
              }}
              autoFocus
            />
            <div className="filterBarSaveActions">
              <button type="button" onClick={() => setSaveModalOpen(false)}>
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveView}
                disabled={!saveName.trim()}
              >
                Save
              </button>
            </div>
          </div>
          </>
        )}
        <span className="filterBarCount" aria-live="polite">
          {visibleCount === totalCount
            ? `${totalCount} tasks`
            : `${visibleCount} of ${totalCount} tasks`}
        </span>
        {hasActiveFilters && (
          <button
            type="button"
            className="filterBarReset"
            onClick={resetFilters}
            aria-label="Clear all filters"
          >
            Clear filters
          </button>
        )}
      </div>

      <div className="filterBarRow2">
        {projects.length > 0 && (
          <div className="filterBarGroup">
            <span className="filterBarLabel">Project</span>
            <div className="filterBarChips">
              {projects.map((p) => {
                const active = filters.projects.includes(p);
                return (
                  <button
                    key={p}
                    type="button"
                    className={`chip ${active ? "chipActive" : ""}`}
                    onClick={() => toggleProject(p)}
                    style={
                      {
                        "--chip-hue": chipHue(p),
                      } as React.CSSProperties
                    }
                  >
                    {toTitle(p)}
                  </button>
                );
              })}
            </div>
          </div>
        )}
        {tags.length > 0 && (
          <div className="filterBarGroup">
            <span className="filterBarLabel">Tag</span>
            <div className="filterBarChips">
              {tags.map((t) => {
                const active = filters.tags.includes(t);
                return (
                  <button
                    key={t}
                    type="button"
                    className={`chip ${active ? "chipActive" : ""}`}
                    onClick={() => toggleTag(t)}
                    style={
                      {
                        "--chip-hue": chipHue(t),
                      } as React.CSSProperties
                    }
                  >
                    {toTitle(t)}
                  </button>
                );
              })}
            </div>
          </div>
        )}
        <div className="filterBarGroup">
          <span className="filterBarLabel">Status</span>
          <div className="filterBarChips">
            {(STATUSES as TaskStatus[]).map((s) => {
              const active = filters.statuses.includes(s);
              return (
                <button
                  key={s}
                  type="button"
                  className={`chip ${active ? "chipActive" : ""}`}
                  onClick={() => toggleStatus(s)}
                >
                  {STATUS_LABEL[s]}
                </button>
              );
            })}
          </div>
        </div>
        <div className="filterBarGroup">
          <span className="filterBarLabel">Priority</span>
          <div className="filterBarChips">
            <button
              type="button"
              className={`chip ${filters.importantOnly ? "chipActive" : ""}`}
              onClick={() => setImportantOnly(!filters.importantOnly)}
            >
              Important
            </button>
            <button
              type="button"
              className={`chip ${filters.urgentOnly ? "chipActive" : ""}`}
              onClick={() => setUrgentOnly(!filters.urgentOnly)}
            >
              Urgent
            </button>
            <button
              type="button"
              className={`chip ${filters.overdueOnly ? "chipActive" : ""}`}
              onClick={() => setOverdueOnly(!filters.overdueOnly)}
            >
              Overdue
            </button>
            <button
              type="button"
              className={`chip ${filters.dueSoonOnly ? "chipActive" : ""}`}
              onClick={() => setDueSoonOnly(!filters.dueSoonOnly)}
            >
              Due soon
            </button>
          </div>
        </div>
        <div className="filterBarGroup">
          <span className="filterBarLabel">Sort</span>
          <select
            className="filterBarSort"
            value={filters.sort}
            onChange={(e) =>
              setSort(e.target.value as "due" | "updated" | "priority")
            }
            aria-label="Sort tasks"
          >
            <option value="updated">Updated</option>
            <option value="due">Due date</option>
            <option value="priority">Priority</option>
          </select>
        </div>
      </div>
    </section>
  );
}
