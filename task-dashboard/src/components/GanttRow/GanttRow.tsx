"use client";

import { useState } from "react";
import { Task } from "@/lib/types";
import { taskShortId, formatDue } from "@/lib/taskUtils";

export interface GanttRowCallbacks {
  onSetStartAt?: (id: string, startAt: string | null) => void;
  onSetDue?: (id: string, dueAt: string | null) => void;
}

interface GanttRowProps {
  task: Task;
  callbacks?: GanttRowCallbacks;
}

/** Format ISO date for input[type="date"] value (YYYY-MM-DD). */
function toInputDate(iso: string | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Parse YYYY-MM-DD to end-of-day ISO. */
function fromInputDateToDue(s: string): string {
  if (!s) return "";
  const d = new Date(s + "T23:59:59.999");
  return d.toISOString();
}

/** Parse YYYY-MM-DD to start-of-day ISO. */
function fromInputDateToStart(s: string): string {
  if (!s) return "";
  const d = new Date(s + "T00:00:00.000");
  return d.toISOString();
}

export function GanttRow({ task, callbacks = {} }: GanttRowProps) {
  const [showStartPicker, setShowStartPicker] = useState(false);
  const [showDuePicker, setShowDuePicker] = useState(false);
  const hasDates = Boolean(task.startAt || task.dueAt);
  const canEdit = Boolean(callbacks.onSetStartAt ?? callbacks.onSetDue);
  const shortId = taskShortId(task);

  return (
    <div className="ganttRow" data-task-id={task.id}>
      <div className="ganttRow-title" title={task.title}>
        {task.title}
      </div>
      <div className="ganttRow-meta">
        <div className="ganttRow-chips">
          {task.project && (
            <span className="ganttRow-chip ganttRow-chip--project" title={task.project}>
              {task.project}
            </span>
          )}
          {task.tags?.length ? (
            task.tags.slice(0, 2).map((tag) => (
              <span key={tag} className="ganttRow-chip" title={tag}>
                {tag}
              </span>
            ))
          ) : null}
        </div>
        <div className="ganttRow-dates">
        {!hasDates && canEdit && (
          <button
            type="button"
            className="ganttRow-addDates"
            onClick={() => {
              const today = new Date();
              const nextWeek = new Date(today);
              nextWeek.setDate(nextWeek.getDate() + 7);
              nextWeek.setHours(23, 59, 59, 999);
              callbacks.onSetStartAt?.(task.id, today.toISOString());
              callbacks.onSetDue?.(task.id, nextWeek.toISOString());
            }}
          >
            Add dates
          </button>
        )}
        {hasDates && (
          <>
            <div className="ganttRow-dateField">
              {callbacks.onSetStartAt ? (
                showStartPicker ? (
                  <input
                    type="date"
                    className="ganttRow-dateInput"
                    value={toInputDate(task.startAt)}
                    onChange={(e) => {
                      const v = e.target.value;
                      callbacks.onSetStartAt!(task.id, v ? fromInputDateToStart(v) : null);
                    }}
                    onBlur={() => setShowStartPicker(false)}
                    onKeyDown={(e) => e.key === "Escape" && setShowStartPicker(false)}
                    autoFocus
                  />
                ) : (
                  <button
                    type="button"
                    className="ganttRow-dateBtn"
                    onClick={() => setShowStartPicker(true)}
                  >
                    {task.startAt ? formatDue(task.startAt) : "Start"}
                  </button>
                )
              ) : (
                <span className="ganttRow-dateStatic">
                  {task.startAt ? formatDue(task.startAt) : "—"}
                </span>
              )}
            </div>
            <span className="ganttRow-dateSep">→</span>
            <div className="ganttRow-dateField">
              {callbacks.onSetDue ? (
                showDuePicker ? (
                  <input
                    type="date"
                    className="ganttRow-dateInput"
                    value={toInputDate(task.dueAt)}
                    onChange={(e) => {
                      const v = e.target.value;
                      callbacks.onSetDue!(task.id, v ? fromInputDateToDue(v) : null);
                    }}
                    onBlur={() => setShowDuePicker(false)}
                    onKeyDown={(e) => e.key === "Escape" && setShowDuePicker(false)}
                    autoFocus
                  />
                ) : (
                  <button
                    type="button"
                    className="ganttRow-dateBtn"
                    onClick={() => setShowDuePicker(true)}
                  >
                    {task.dueAt ? formatDue(task.dueAt) : "Due"}
                  </button>
                )
              ) : (
                <span className="ganttRow-dateStatic">
                  {task.dueAt ? formatDue(task.dueAt) : "—"}
                </span>
              )}
            </div>
          </>
        )}
        </div>
        <span className="ganttRow-id" title={task.id}>
          {shortId}
        </span>
      </div>
    </div>
  );
}
