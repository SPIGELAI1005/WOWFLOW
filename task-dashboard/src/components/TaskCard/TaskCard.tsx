"use client";

import { useRef, useState, useEffect } from "react";
import { Task, TaskStatus, STATUSES, STATUS_LABEL, GOVERNANCE_GATE_LABELS } from "@/lib/types";
import {
  taskShortId,
  relativeTime,
  isOverdue,
  formatDue,
  dueToday,
  dueTomorrow,
  dueNextWeek,
  startToday,
  startTomorrow,
} from "@/lib/taskUtils";
import { TaskHoverInfo } from "@/components/ui/TaskHoverInfo";
import { getEvaluationScore } from "@/lib/governance";

export type TaskCardView = "board" | "matrix" | "list";

export interface TaskCardCallbacks {
  onToggleImportant?: (id: string) => void;
  onToggleUrgent?: (id: string) => void;
  onSetDue?: (id: string, dueAt: string | null) => void;
  /** Gantt/list: set task start date (ISO string or null to clear) */
  onSetStartAt?: (id: string, startAt: string | null) => void;
  onMove?: (id: string, status: TaskStatus) => void;
  /** Matrix view: move task to Eisenhower quadrant (Do / Schedule / Delegate / Eliminate) */
  onMoveToQuadrant?: (id: string, quad: string) => void;
  onOpenDetails?: (id: string) => void;
}

export interface QuadrantOption {
  id: string;
  label: string;
}

export interface TaskCardDragProps {
  setNodeRef: (el: HTMLElement | null) => void;
  style: React.CSSProperties;
  isDragging: boolean;
  dragHandleProps: Record<string, unknown>;
}

export interface TaskCardProps {
  task: Task;
  view: TaskCardView;
  callbacks?: TaskCardCallbacks;
  dragProps?: TaskCardDragProps;
  /** Matrix view: options for "Move to quadrant" menu */
  quadrantOptions?: QuadrantOption[];
}

export function TaskCard({ task, view, callbacks = {}, dragProps, quadrantOptions }: TaskCardProps) {
  const [dueMenuOpen, setDueMenuOpen] = useState(false);
  const [moveMenuOpen, setMoveMenuOpen] = useState(false);
  const [quadrantMenuOpen, setQuadrantMenuOpen] = useState(false);
  const [showTooltip, setShowTooltip] = useState(false);
  const [tooltipRect, setTooltipRect] = useState<DOMRect | null>(null);
  const dueBtnRef = useRef<HTMLButtonElement>(null);
  const moveBtnRef = useRef<HTMLButtonElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const tooltipDelayRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (tooltipDelayRef.current) clearTimeout(tooltipDelayRef.current);
    };
  }, []);

  const shortId = taskShortId(task);
  const overdue = isOverdue(task);
  const isDone = task.status === "DONE";
  const governance = task.governance;

  const c = callbacks;
  const canEdit = Boolean(
    c.onToggleImportant ?? c.onToggleUrgent ?? c.onSetDue ?? c.onSetStartAt ?? c.onMove ?? c.onMoveToQuadrant ?? c.onOpenDetails
  );

  const wrapperClassName = [
    "taskCard",
    "taskCard--" + view,
    isDone && "taskCard--done",
    overdue && "taskCard--overdue",
    dragProps?.isDragging && "taskCard--dragging",
  ]
    .filter(Boolean)
    .join(" ");

  const content = (
    <>
      <TaskHoverInfo
        task={task}
        anchorRect={tooltipRect}
        visible={showTooltip}
      />
      {(view === "board" || view === "matrix") && dragProps && (
        <button
          type="button"
          className="taskCard-dragHandle"
          aria-label={view === "matrix" ? `Drag to quadrant "${task.title}"` : `Drag to move "${task.title}"`}
          {...dragProps.dragHandleProps}
        >
          ⋮⋮
        </button>
      )}

      <div className="taskCard-header">
        <h3 className="taskCard-title" title={task.title}>
          {task.title}
        </h3>
      </div>

      <div className="taskCard-meta">
        {task.project ? (
          <span className="taskCard-chip taskCard-chip--project" title={`Project: ${task.project}`}>
            {task.project}
          </span>
        ) : null}
        {(task.tags?.length ?? 0) > 0
          ? task.tags!.slice(0, 3).map((tag) => (
              <span key={tag} className="taskCard-chip taskCard-chip--tag" title={`Tag: ${tag}`}>
                {tag}
              </span>
            ))
          : null}
        {governance ? (
          <span className="taskCard-chip taskCard-chip--tag" title={GOVERNANCE_GATE_LABELS[governance.currentGate]}>
            {governance.currentGate}
          </span>
        ) : null}
        {governance ? (
          <span className="taskCard-chip taskCard-chip--tag" title="Weighted governance evaluation">
            Score {getEvaluationScore(governance.evaluation)}
          </span>
        ) : null}
        {task.important && (
          <span
            className="taskCard-priority taskCard-priority--important"
            title="Important"
            aria-label="Important"
          >
            ★
          </span>
        )}
        {task.urgent && (
          <span
            className="taskCard-priority taskCard-priority--urgent"
            title="Urgent"
            aria-label="Urgent"
          >
            !
          </span>
        )}
      </div>

      <div className="taskCard-footer">
        <div className="taskCard-footerLeft">
          <span
            className="taskCard-id"
            title={`ID: ${task.id}`}
            aria-label={`Task identifier ${shortId}`}
          >
            {shortId}
          </span>
          {view === "list" && task.startAt && task.dueAt && (
            <span className="taskCard-range" title={`${task.startAt} → ${task.dueAt}`}>
              {formatDue(task.startAt)} → {formatDue(task.dueAt)}
            </span>
          )}
          {view !== "list" && task.dueAt && (
            <span
              className={`taskCard-due ${overdue ? "taskCard-due--overdue" : ""}`}
              title={new Date(task.dueAt).toLocaleString()}
            >
              {formatDue(task.dueAt)}
              {overdue && " (overdue)"}
            </span>
          )}
          <span className="taskCard-updated" title={task.updatedAt}>
            {relativeTime(task.updatedAt)}
          </span>
        </div>
        {canEdit && (
          <div className="taskCard-actions">
            {c.onToggleImportant != null && (
              <button
                type="button"
                className="taskCard-actionBtn"
                onClick={() => c.onToggleImportant!(task.id)}
                aria-pressed={task.important}
                aria-label={task.important ? "Mark not important" : "Mark important"}
                title={task.important ? "Not important" : "Important"}
              >
                ★
              </button>
            )}
            {c.onToggleUrgent != null && (
              <button
                type="button"
                className="taskCard-actionBtn"
                onClick={() => c.onToggleUrgent!(task.id)}
                aria-pressed={task.urgent}
                aria-label={task.urgent ? "Mark not urgent" : "Mark urgent"}
                title={task.urgent ? "Not urgent" : "Urgent"}
              >
                !
              </button>
            )}
            {c.onSetDue != null && (
              <div className="taskCard-popoverWrap">
                <button
                  ref={dueBtnRef}
                  type="button"
                  className="taskCard-actionBtn"
                  onClick={() => setDueMenuOpen((o) => !o)}
                  aria-haspopup="true"
                  aria-expanded={dueMenuOpen}
                  aria-label="Set due date"
                  title="Set due date"
                >
                  📅
                </button>
                {dueMenuOpen && (
                  <>
                    <div
                      className="taskCard-backdrop"
                      aria-hidden
                      onClick={() => setDueMenuOpen(false)}
                    />
                    <div className="taskCard-menu" role="menu">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          c.onSetDue!(task.id, dueToday());
                          setDueMenuOpen(false);
                        }}
                      >
                        Today
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          c.onSetDue!(task.id, dueTomorrow());
                          setDueMenuOpen(false);
                        }}
                      >
                        Tomorrow
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          c.onSetDue!(task.id, dueNextWeek());
                          setDueMenuOpen(false);
                        }}
                      >
                        Next week
                      </button>
                      {task.dueAt && (
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            c.onSetDue!(task.id, null);
                            setDueMenuOpen(false);
                          }}
                        >
                          Clear due
                        </button>
                      )}
                      {c.onSetStartAt != null && (
                        <>
                          <div className="taskCard-menuDivider" role="separator" />
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              c.onSetStartAt!(task.id, startToday());
                              setDueMenuOpen(false);
                            }}
                          >
                            Start: Today
                          </button>
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              c.onSetStartAt!(task.id, startTomorrow());
                              setDueMenuOpen(false);
                            }}
                          >
                            Start: Tomorrow
                          </button>
                          {task.startAt && (
                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => {
                                c.onSetStartAt!(task.id, null);
                                setDueMenuOpen(false);
                              }}
                            >
                              Clear start
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </>
                )}
              </div>
            )}
            {c.onMove != null && (
              <div className="taskCard-popoverWrap">
                <button
                  ref={moveBtnRef}
                  type="button"
                  className="taskCard-actionBtn"
                  onClick={() => setMoveMenuOpen((o) => !o)}
                  aria-haspopup="true"
                  aria-expanded={moveMenuOpen}
                  aria-label="Move to column"
                  title="Move to"
                >
                  →
                </button>
                {moveMenuOpen && (
                  <>
                    <div
                      className="taskCard-backdrop"
                      aria-hidden
                      onClick={() => setMoveMenuOpen(false)}
                    />
                    <div className="taskCard-menu" role="menu">
                      {STATUSES.map((s) => (
                        <button
                          key={s}
                          type="button"
                          role="menuitem"
                          disabled={s === task.status}
                          onClick={() => {
                            c.onMove!(task.id, s);
                            setMoveMenuOpen(false);
                          }}
                        >
                          {STATUS_LABEL[s]}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}
            {view === "matrix" && c.onMoveToQuadrant != null && quadrantOptions != null && quadrantOptions.length > 0 && (
              <div className="taskCard-popoverWrap">
                <button
                  type="button"
                  className="taskCard-actionBtn"
                  onClick={() => setQuadrantMenuOpen((o) => !o)}
                  aria-haspopup="true"
                  aria-expanded={quadrantMenuOpen}
                  aria-label="Move to quadrant"
                  title="Move to quadrant"
                >
                  ◫
                </button>
                {quadrantMenuOpen && (
                  <>
                    <div
                      className="taskCard-backdrop"
                      aria-hidden
                      onClick={() => setQuadrantMenuOpen(false)}
                    />
                    <div className="taskCard-menu" role="menu">
                      {quadrantOptions.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            c.onMoveToQuadrant!(task.id, opt.id);
                            setQuadrantMenuOpen(false);
                          }}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}
            {c.onOpenDetails != null && (
              <button
                type="button"
                className="taskCard-actionBtn"
                onClick={() => c.onOpenDetails!(task.id)}
                aria-label="Open details"
                title="Open details"
              >
                ⋯
              </button>
            )}
          </div>
        )}
      </div>
    </>
  );

  const style = dragProps?.style;

  function setRef(el: HTMLDivElement | null) {
    (cardRef as React.MutableRefObject<HTMLDivElement | null>).current = el;
    dragProps?.setNodeRef?.(el);
  }

  return (
    <div
      ref={setRef}
      className={wrapperClassName}
      style={style}
      aria-describedby={dragProps?.isDragging ? undefined : `task-info-${task.id}`}
      data-status={task.status}
      onMouseEnter={() => {
        if (cardRef.current) setTooltipRect(cardRef.current.getBoundingClientRect());
        if (tooltipDelayRef.current) clearTimeout(tooltipDelayRef.current);
        tooltipDelayRef.current = setTimeout(() => setShowTooltip(true), 250);
      }}
      onMouseLeave={() => {
        if (tooltipDelayRef.current) clearTimeout(tooltipDelayRef.current);
        setShowTooltip(false);
        setTooltipRect(null);
      }}
    >
      {content}
    </div>
  );
}
