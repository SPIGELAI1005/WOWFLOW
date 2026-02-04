"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { GanttItem } from "@/lib/ganttUtils";
import {
  dateToPosition,
  positionToDate,
  formatDateForTooltip,
  formatDurationDays,
  startOfDay,
  endOfDay,
} from "@/lib/ganttUtils";

interface GanttBarProps {
  item: GanttItem;
  rangeStart: Date;
  rangeEnd: Date;
  chartWidthPx: number;
  rowHeight: number;
  onUpdate: (taskId: string, startAt: string, dueAt: string) => void;
  /** Called when drag/resize ends so parent can persist (e.g. save to API) once. */
  onDragEnd?: () => void;
}

type DragMode = "move" | "resize-start" | "resize-end" | null;

export function GanttBar({
  item,
  rangeStart,
  rangeEnd,
  chartWidthPx,
  rowHeight,
  onUpdate,
  onDragEnd,
}: GanttBarProps) {
  const [tooltip, setTooltip] = useState(false);
  const [dragMode, setDragMode] = useState<DragMode>(null);
  const startXRef = useRef(0);
  const startStartRef = useRef(new Date(0));
  const startEndRef = useRef(new Date(0));

  const startPx = dateToPosition(item.start, rangeStart, rangeEnd, chartWidthPx);
  const endPx = dateToPosition(item.end, rangeStart, rangeEnd, chartWidthPx);
  const left = Math.min(startPx, endPx);
  const width = Math.max(4, Math.abs(endPx - startPx));
  const isMilestone = item.isMilestone;

  const handleMouseDown = useCallback(
    (e: React.MouseEvent, mode: DragMode) => {
      e.preventDefault();
      e.stopPropagation();
      if (!mode) return;
      setDragMode(mode);
      startXRef.current = e.clientX;
      startStartRef.current = new Date(item.start);
      startEndRef.current = new Date(item.end);
    },
    [item.start, item.end]
  );

  const handleGlobalMouseMove = useCallback(
    (e: MouseEvent) => {
      if (dragMode === null) return;
      const deltaPx = e.clientX - startXRef.current;
      const deltaMs =
        (deltaPx / chartWidthPx) * (rangeEnd.getTime() - rangeStart.getTime());
      const startStart = startStartRef.current.getTime();
      const startEnd = startEndRef.current.getTime();
      let newStart: Date;
      let newEnd: Date;
      if (dragMode === "move") {
        newStart = new Date(startStart + deltaMs);
        newEnd = new Date(startEnd + deltaMs);
      } else if (dragMode === "resize-start") {
        newStart = new Date(startStart + deltaMs);
        newEnd = new Date(startEnd);
        if (newStart.getTime() > newEnd.getTime()) newStart = new Date(startEnd);
      } else {
        newStart = new Date(startStart);
        newEnd = new Date(startEnd + deltaMs);
        if (newEnd.getTime() < newStart.getTime()) newEnd = new Date(startStart);
      }
      const startAt = startOfDay(newStart).toISOString();
      const dueAt = endOfDay(newEnd).toISOString();
      onUpdate(item.task.id, startAt, dueAt);
    },
    [dragMode, chartWidthPx, rangeStart, rangeEnd, item.task.id, onUpdate]
  );

  const handleGlobalMouseUp = useCallback(() => {
    setDragMode(null);
    onDragEnd?.();
  }, [onDragEnd]);

  useEffect(() => {
    if (dragMode === null) return;
    window.addEventListener("mousemove", handleGlobalMouseMove);
    window.addEventListener("mouseup", handleGlobalMouseUp);
    return () => {
      window.removeEventListener("mousemove", handleGlobalMouseMove);
      window.removeEventListener("mouseup", handleGlobalMouseUp);
    };
  }, [dragMode, handleGlobalMouseMove, handleGlobalMouseUp]);

  const durationText = formatDurationDays(item.start, item.end);

  return (
    <div
      className={`ganttBarWrap ${dragMode ? "ganttBarWrap--dragging" : ""}`}
      style={{ left: 0, top: 0, right: 0, bottom: 0, position: "absolute" }}
    >
      <div
        className={`ganttBar ${isMilestone ? "ganttBar--milestone" : ""}`}
        style={{
          left: `${left}px`,
          width: `${width}px`,
          height: Math.min(24, rowHeight - 8),
          top: (rowHeight - Math.min(24, rowHeight - 8)) / 2,
        }}
        onMouseDown={(e) => handleMouseDown(e, "move")}
        onMouseEnter={() => setTooltip(true)}
        onMouseLeave={() => setTooltip(false)}
      >
        {!isMilestone && (
          <>
            <span
              className="ganttBar-resize ganttBar-resize--start"
              onMouseDown={(e) => handleMouseDown(e, "resize-start")}
              aria-hidden
            />
            <span
              className="ganttBar-resize ganttBar-resize--end"
              onMouseDown={(e) => handleMouseDown(e, "resize-end")}
              aria-hidden
            />
          </>
        )}
      </div>
      {tooltip && (
        <div
          className="ganttBar-tooltip"
          role="tooltip"
          style={{
            left: `${left + width / 2}px`,
            top: 0,
            transform: "translate(-50%, -100%)",
          }}
        >
          <strong>{item.task.title}</strong>
          <div>{formatDateForTooltip(item.start)} → {formatDateForTooltip(item.end)}</div>
          <div>{durationText}</div>
        </div>
      )}
    </div>
  );
}
