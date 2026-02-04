"use client";

import { useState } from "react";
import { STATUS_LABEL, TaskStatus } from "@/lib/types";

const NEW_STATUSES: TaskStatus[] = ["BACKLOG", "INBOX", "NOW", "NEXT", "LATER"];

export interface NewTaskPayload {
  title: string;
  notes?: string;
  important: boolean;
  urgent: boolean;
  status: TaskStatus;
}

interface NewTaskFormProps {
  onSubmit: (payload: NewTaskPayload) => void;
  onCancel: () => void;
}

export function NewTaskForm({ onSubmit, onCancel }: NewTaskFormProps) {
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [important, setImportant] = useState(false);
  const [urgent, setUrgent] = useState(false);
  const [status, setStatus] = useState<TaskStatus>("INBOX");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    onSubmit({
      title: trimmed,
      notes: notes.trim() || undefined,
      important,
      urgent,
      status,
    });
    setTitle("");
    setNotes("");
    setImportant(false);
    setUrgent(false);
    setStatus("INBOX");
  }

  return (
    <form
      className="newTaskForm"
      onSubmit={handleSubmit}
      aria-label="Create new task"
    >
      <label className="newTaskFormLabel">
        <span className="visually-hidden">Title</span>
        <input
          type="text"
          className="newTaskFormInput"
          placeholder="Task title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          autoFocus
          required
          aria-label="Task title"
        />
      </label>
      <label className="newTaskFormLabel">
        <span className="visually-hidden">Notes (optional)</span>
        <textarea
          className="newTaskFormTextarea"
          placeholder="Notes (optional)"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={2}
          aria-label="Notes optional"
        />
      </label>
      <div className="newTaskFormRow">
        <label className="newTaskFormCheck">
          <input
            type="checkbox"
            checked={important}
            onChange={(e) => setImportant(e.target.checked)}
            aria-label="Important"
          />
          <span>Important</span>
        </label>
        <label className="newTaskFormCheck">
          <input
            type="checkbox"
            checked={urgent}
            onChange={(e) => setUrgent(e.target.checked)}
            aria-label="Urgent"
          />
          <span>Urgent</span>
        </label>
      </div>
      <div className="newTaskFormRow">
        <span className="newTaskFormStatusLabel">Status:</span>
        <div className="newTaskFormStatus" role="group" aria-label="Status">
          {NEW_STATUSES.map((s) => (
            <label key={s} className="newTaskFormStatusOption">
              <input
                type="radio"
                name="newTaskStatus"
                value={s}
                checked={status === s}
                onChange={() => setStatus(s)}
                aria-label={STATUS_LABEL[s]}
              />
              <span>{STATUS_LABEL[s]}</span>
            </label>
          ))}
        </div>
      </div>
      <div className="newTaskFormActions">
        <button type="button" className="newTaskFormBtn newTaskFormBtnSecondary" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="newTaskFormBtn newTaskFormBtnPrimary" disabled={!title.trim()}>
          Add task
        </button>
      </div>
    </form>
  );
}
