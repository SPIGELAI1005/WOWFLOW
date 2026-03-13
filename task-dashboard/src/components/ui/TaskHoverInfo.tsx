"use client";

import { createPortal } from "react-dom";
import { Task } from "@/lib/types";
import { STATUS_LABEL } from "@/lib/types";

interface TaskHoverInfoProps {
  task: Task;
  /** Bounding box of the card used to position portal tooltip. */
  anchorRect?: DOMRect | null;
  visible?: boolean;
}

export function TaskHoverInfo({ task, anchorRect, visible }: TaskHoverInfoProps) {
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

  if (typeof visible === "boolean") {
    if (!visible || !anchorRect || typeof document === "undefined") {
      return <span id={`task-info-${task.id}`} className="sr-only" aria-hidden />;
    }
    return createPortal(
      <div
        className="taskHoverInfoAnchor"
        style={{
          position: "fixed",
          left: anchorRect.left,
          top: anchorRect.top,
          width: anchorRect.width,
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
