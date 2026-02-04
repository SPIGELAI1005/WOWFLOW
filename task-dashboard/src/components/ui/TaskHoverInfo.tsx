"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Task } from "@/lib/types";
import { STATUS_LABEL } from "@/lib/types";

interface TaskHoverInfoProps {
  task: Task;
  /** When set with visible, tooltip is rendered in a portal so it is not clipped by overflow. */
  anchorRef?: React.RefObject<HTMLElement | null>;
  visible?: boolean;
}

export function TaskHoverInfo({ task, anchorRef, visible }: TaskHoverInfoProps) {
  const [rect, setRect] = useState<DOMRect | null>(null);

  useEffect(() => {
    if (!visible || !anchorRef?.current) {
      setRect(null);
      return;
    }
    setRect(anchorRef.current.getBoundingClientRect());
  }, [visible, anchorRef]);

  const meta: string[] = [STATUS_LABEL[task.status]];
  if (task.project) meta.push(task.project);
  if (task.important) meta.push("Important");
  if (task.urgent) meta.push("Urgent");
  if (task.tags?.length) meta.push(task.tags.join(", "));

  const tooltipContent = (
    <div className="taskHoverInfo taskHoverInfo--portal" role="tooltip" id={`task-info-${task.id}`}>
      <div className="taskHoverInfoTitle">{task.title}</div>
      {task.notes?.trim() ? (
        <div className="taskHoverInfoNotes">{task.notes.trim()}</div>
      ) : null}
      {meta.length > 0 ? (
        <div className="taskHoverInfoMeta">{meta.join(" · ")}</div>
      ) : null}
    </div>
  );

  if (anchorRef != null && typeof visible === "boolean") {
    if (!visible || !rect || typeof document === "undefined") {
      return <span id={`task-info-${task.id}`} className="sr-only" aria-hidden />;
    }
    return createPortal(
      <div
        className="taskHoverInfoAnchor"
        style={{
          position: "fixed",
          left: rect.left,
          top: rect.top,
          width: rect.width,
          height: 0,
          pointerEvents: "none",
        }}
      >
        {tooltipContent}
      </div>,
      document.body
    );
  }

  return tooltipContent;
}
