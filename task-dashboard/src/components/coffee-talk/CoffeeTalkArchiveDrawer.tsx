"use client";

import { useEffect, useRef } from "react";
import type { CoffeeTalkDayPreview } from "@/lib/coffeeTalkTypes";
import { formatCoffeeTalkDate, getTodayDateKey } from "@/lib/coffeeTalkTypes";

interface CoffeeTalkArchiveDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  previews: CoffeeTalkDayPreview[];
  selectedDate: string;
  onSelectDate: (date: string) => void;
}

export function CoffeeTalkArchiveDrawer({
  isOpen,
  onClose,
  previews,
  selectedDate,
  onSelectDate,
}: CoffeeTalkArchiveDrawerProps) {
  const drawerRef = useRef<HTMLDivElement>(null);

  // Close on Escape
  useEffect(() => {
    if (!isOpen) return;
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [isOpen, onClose]);

  // Close on click outside
  useEffect(() => {
    if (!isOpen) return;
    function handleClick(e: MouseEvent) {
      if (drawerRef.current && !drawerRef.current.contains(e.target as Node)) {
        onClose();
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const today = getTodayDateKey();

  return (
    <div className="ctArchiveOverlay">
      <div ref={drawerRef} className="ctArchiveDrawer">
        <header className="ctArchiveHeader">
          <h2 className="ctArchiveTitle">Archive</h2>
          <button
            type="button"
            className="ctArchiveClose"
            onClick={onClose}
            aria-label="Close archive"
          >
            ✕
          </button>
        </header>

        <div className="ctArchiveList">
          {previews.length === 0 ? (
            <p className="ctArchiveEmpty">No past days recorded yet.</p>
          ) : (
            previews.map((p) => (
              <button
                key={p.date}
                type="button"
                className={`ctArchiveItem ${p.date === selectedDate ? "ctArchiveItem--selected" : ""}`}
                onClick={() => {
                  onSelectDate(p.date);
                  onClose();
                }}
              >
                <span className="ctArchiveItemDate">
                  {formatCoffeeTalkDate(p.date)}
                  {p.date === today && <span className="ctArchiveItemToday">Today</span>}
                </span>
                <div className="ctArchiveItemStats">
                  {p.achievementCount > 0 && (
                    <span className="ctArchiveStat" title="Achievements">
                      🏆 {p.achievementCount}
                    </span>
                  )}
                  {p.lessonsCount > 0 && (
                    <span className="ctArchiveStat" title="Lessons learned">
                      🎓 {p.lessonsCount}
                    </span>
                  )}
                  {p.totalTodosCount > 0 && (
                    <span className="ctArchiveStat" title="Todos">
                      ✅ {p.completedTodosCount}/{p.totalTodosCount}
                    </span>
                  )}
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
