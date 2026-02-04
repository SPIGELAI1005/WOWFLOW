"use client";

import { useEffect, useMemo, useState } from "react";
import { STATUS_LABEL, Task, TaskStatus } from "@/lib/types";

const EDIT_STATUSES: TaskStatus[] = ["INBOX", "NOW", "NEXT", "LATER", "DONE", "BACKLOG"];

export type TaskModalMode = "edit" | "create";

export interface TaskModalSubmitPayload {
  title: string;
  notes?: string;
  status: TaskStatus;
  important: boolean;
  urgent: boolean;
}

export function TaskModal({
  open,
  mode,
  task,
  initialStatus,
  onClose,
  onSubmit,
}: {
  open: boolean;
  mode: TaskModalMode;
  task?: Task;
  initialStatus?: TaskStatus; // used for create
  onClose: () => void;
  onSubmit: (payload: TaskModalSubmitPayload) => void;
}) {
  const seed = useMemo(() => {
    if (mode === "edit" && task) {
      return {
        title: task.title,
        notes: task.notes || "",
        status: task.status,
        important: task.important,
        urgent: task.urgent,
      };
    }
    return {
      title: "",
      notes: "",
      status: initialStatus ?? "INBOX",
      important: false,
      urgent: false,
    };
  }, [mode, task, initialStatus]);

  const [title, setTitle] = useState(seed.title);
  const [notes, setNotes] = useState(seed.notes);
  const [status, setStatus] = useState<TaskStatus>(seed.status);
  const [important, setImportant] = useState(seed.important);
  const [urgent, setUrgent] = useState(seed.urgent);

  // Re-seed when a different task is opened
  useEffect(() => {
    if (!open) return;
    setTitle(seed.title);
    setNotes(seed.notes);
    setStatus(seed.status);
    setImportant(seed.important);
    setUrgent(seed.urgent);
  }, [open, seed]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "enter") {
        handleSubmit();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, title, notes, status, important, urgent]);

  if (!open) return null;

  function handleSubmit() {
    const trimmed = title.trim();
    if (!trimmed) return;
    onSubmit({
      title: trimmed,
      notes: notes.trim() || undefined,
      status,
      important,
      urgent,
    });
  }

  return (
    <>
      <div className="taskModalBackdrop" aria-hidden onClick={onClose} />
      <div
        className="taskModal"
        role="dialog"
        aria-modal="true"
        aria-label={mode === "edit" ? "Edit task" : "Create task"}
      >
        <div className="taskModalHeader">
          <div className="taskModalTitle">
            {mode === "edit" ? "Edit Task" : "Add Task"}
          </div>
          <button type="button" className="taskModalClose" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>

        <div className="taskModalBody">
          <label className="taskModalLabel">
            <span>Title</span>
            <input
              className="taskModalInput"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              autoFocus
              placeholder="Task title"
            />
          </label>

          <label className="taskModalLabel">
            <span>Notes</span>
            <textarea
              className="taskModalTextarea"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional notes"
              rows={4}
            />
          </label>

          <div className="taskModalRow">
            <label className="taskModalCheck">
              <input type="checkbox" checked={important} onChange={(e) => setImportant(e.target.checked)} />
              <span>Important</span>
            </label>
            <label className="taskModalCheck">
              <input type="checkbox" checked={urgent} onChange={(e) => setUrgent(e.target.checked)} />
              <span>Urgent</span>
            </label>
          </div>

          <div className="taskModalLabel">
            <span>Status</span>
            <div className="taskModalStatus" role="group" aria-label="Status">
              {EDIT_STATUSES.map((s) => (
                <label key={s} className={`taskModalStatusOption ${status === s ? "taskModalStatusOptionActive" : ""}`}>
                  <input
                    type="radio"
                    name="taskModalStatus"
                    value={s}
                    checked={status === s}
                    onChange={() => setStatus(s)}
                  />
                  <span>{STATUS_LABEL[s]}</span>
                </label>
              ))}
            </div>
          </div>
        </div>

        <div className="taskModalFooter">
          <button type="button" className="taskModalBtn taskModalBtnSecondary" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="taskModalBtn taskModalBtnPrimary"
            disabled={!title.trim()}
            onClick={handleSubmit}
          >
            {mode === "edit" ? "Save" : "Add"}
          </button>
        </div>

        <div className="taskModalHint" aria-hidden>
          Tip: Esc closes • Ctrl/⌘+Enter saves
        </div>
      </div>
    </>
  );
}
