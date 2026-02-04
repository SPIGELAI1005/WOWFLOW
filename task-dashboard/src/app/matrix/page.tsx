"use client";

import { useEffect, useMemo, useState } from "react";
import {
  DndContext,
  DragEndEvent,
  DragOverEvent,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { useDraggable } from "@dnd-kit/core";
import { useDroppable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { CollapsibleFilter } from "@/components/CollapsibleFilter";
import { FilterPanelContent } from "@/components/FilterPanelContent";
import { Navbar } from "@/components/Navbar";
import { TaskCard, type TaskCardCallbacks } from "@/components/TaskCard";
import { EmptyColumn } from "@/components/ui/EmptyColumn";
import { TaskSkeleton } from "@/components/ui/TaskSkeleton";
import { useFilter, useVisibleTasks, useFilterOptions } from "@/context/FilterContext";
import {
  type Quad,
  quadFor,
  quadToFlags,
  QUADS,
  QUAD_META,
  getQuadrantOptions,
} from "@/lib/matrixQuads";
import { Task, TaskStore } from "@/lib/types";

const QUAD_PREFIX = "quad-";

function MatrixDraggableCard({
  task,
  callbacks,
  quadrantOptions,
}: {
  task: Task;
  callbacks: TaskCardCallbacks;
  quadrantOptions: { id: string; label: string }[];
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: task.id,
  });
  return (
    <TaskCard
      task={task}
      view="matrix"
      callbacks={callbacks}
      quadrantOptions={quadrantOptions}
      dragProps={{
        setNodeRef,
        style: { transform: CSS.Translate.toString(transform), transition: "transform 0.2s ease" },
        isDragging,
        dragHandleProps: { ...attributes, ...listeners },
      }}
    />
  );
}

function MatrixQuadrant({
  quad,
  tasks,
  isOver,
  isExpanded,
  isCollapsed,
  onHeaderClick,
  callbacks,
  quadrantOptions,
}: {
  quad: Quad;
  tasks: Task[];
  isOver: boolean;
  isExpanded: boolean;
  isCollapsed: boolean;
  onHeaderClick: (q: Quad) => void;
  callbacks: TaskCardCallbacks;
  quadrantOptions: { id: string; label: string }[];
}) {
  const { setNodeRef, isOver: isOverDroppable } = useDroppable({
    id: QUAD_PREFIX + quad,
  });
  const meta = QUAD_META[quad];
  const showDropIndicator = isOver || isOverDroppable;

  return (
    <div
      ref={setNodeRef}
      className={`matrixQuad ${showDropIndicator ? "matrixQuad--over" : ""} ${isExpanded ? "matrixQuad--expanded" : ""} ${isCollapsed ? "matrixQuad--collapsed" : ""}`}
      data-quad={quad}
    >
      <button
        type="button"
        className="matrixQuadHeader matrixQuadHeaderButton"
        onClick={() => onHeaderClick(quad)}
        aria-expanded={isExpanded}
        aria-label={isExpanded ? `Collapse ${meta.label}` : `Expand ${meta.label}`}
      >
        <span className="matrixQuadHeaderExpandIcon" aria-hidden>
          {isExpanded ? "▼" : "▶"}
        </span>
        <h2 className="matrixQuadTitle">{meta.label}</h2>
        {!isCollapsed && <span className="matrixQuadHint">{meta.hint}</span>}
        <span className="pill" aria-label={`${tasks.length} tasks`}>
          {tasks.length}
        </span>
      </button>
      <div className="matrixQuadBody">
        {tasks.length === 0 ? (
          <EmptyColumn message="Drop here" />
        ) : (
          tasks.map((t) => (
            <MatrixDraggableCard
              key={t.id}
              task={t}
              callbacks={callbacks}
              quadrantOptions={quadrantOptions}
            />
          ))
        )}
      </div>
    </div>
  );
}

export default function MatrixPage() {
  const [store, setStore] = useState<TaskStore | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  const [expandedQuad, setExpandedQuad] = useState<Quad | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } })
  );

  useEffect(() => {
    fetch("/api/tasks")
      .then((r) => {
        if (!r.ok) throw new Error(`API ${r.status}`);
        return r.json();
      })
      .then((data) => {
        if (data?.version === 1 && Array.isArray(data.tasks)) setStore(data);
        else setStore({ version: 1, updatedAt: new Date().toISOString(), tasks: [] });
      })
      .catch((e) => setError(String(e.message || e)));
  }, []);

  const tasks = store?.tasks ?? [];
  const visibleTasks = useVisibleTasks(tasks);
  const { projects, tags } = useFilterOptions(tasks);
  const { resetFilters } = useFilter();
  const hasActiveFilters = visibleTasks.length < tasks.length;

  const byQuad = useMemo(() => {
    const map: Record<Quad, Task[]> = { DO: [], SCHEDULE: [], DELEGATE: [], ELIMINATE: [] };
    for (const t of visibleTasks) map[quadFor(t)].push(t);
    return map;
  }, [visibleTasks]);

  const quadrantOptions = useMemo(() => getQuadrantOptions(), []);

  async function save(next: TaskStore) {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/tasks", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(next),
      });
      if (!res.ok) throw new Error(await res.text());
      setStore(await res.json());
    } catch (e) {
      setError(String(e));
    } finally {
      setSaving(false);
    }
  }

  function updateTask(updater: (t: Task) => Task) {
    if (!store) return;
    const nextTasks = store.tasks.map((t) => {
      const next = updater(t);
      return next !== t ? { ...next, updatedAt: new Date().toISOString() } : t;
    });
    setStore({ ...store, tasks: nextTasks });
    save({ ...store, tasks: nextTasks });
  }

  function moveToQuadrant(taskId: string, quad: string) {
    if (!QUADS.includes(quad as Quad)) return;
    const flags = quadToFlags(quad as Quad);
    updateTask((t) =>
      t.id === taskId ? { ...t, important: flags.important, urgent: flags.urgent } : t
    );
  }

  const taskCallbacks: TaskCardCallbacks = {
    onToggleImportant: (id) => updateTask((t) => (t.id === id ? { ...t, important: !t.important } : t)),
    onToggleUrgent: (id) => updateTask((t) => (t.id === id ? { ...t, urgent: !t.urgent } : t)),
    onSetDue: (id, dueAt) =>
      updateTask((t) => (t.id === id ? { ...t, dueAt: dueAt ?? undefined } : t)),
    onMove: (id, status) => {
      if (!store) return;
      const nextTasks = store.tasks.map((t) =>
        t.id === id ? { ...t, status, updatedAt: new Date().toISOString() } : t
      );
      setStore({ ...store, tasks: nextTasks });
      save({ ...store, tasks: nextTasks });
    },
    onMoveToQuadrant: moveToQuadrant,
  };

  function handleDragOver(e: DragOverEvent) {
    setOverId(e.over?.id ? String(e.over.id) : null);
  }

  function handleDragEnd(e: DragEndEvent) {
    setOverId(null);
    const activeId = String(e.active.id);
    const overIdRaw = e.over?.id ? String(e.over.id) : null;
    if (!overIdRaw || !overIdRaw.startsWith(QUAD_PREFIX)) return;
    const quad = overIdRaw.slice(QUAD_PREFIX.length) as Quad;
    if (!QUADS.includes(quad)) return;
    const task = store?.tasks.find((t) => t.id === activeId);
    if (!task) return;
    const flags = quadToFlags(quad);
    if (task.important === flags.important && task.urgent === flags.urgent) return;
    updateTask((t) =>
      t.id === activeId ? { ...t, important: flags.important, urgent: flags.urgent } : t
    );
  }

  function handleQuadrantHeaderClick(quad: Quad) {
    setExpandedQuad((prev) => (prev === quad ? null : quad));
  }

  const quadrantOrder = useMemo(() => {
    if (!expandedQuad) return QUADS;
    return [...QUADS.filter((q) => q !== expandedQuad), expandedQuad];
  }, [expandedQuad]);

  if (error) {
    return (
      <div className="container pageMessage" role="alert">
        Error: {error}
      </div>
    );
  }

  if (!store) {
    return (
      <div className="container">
        <Navbar subtitle="Eisenhower Matrix · Loading…" />
        <div className="pageWithFilter">
          <main className="pageMain">
            <div className="matrix2x2" style={{ marginTop: 0 }}>
              {QUADS.map((q) => (
                <div key={q} className="matrixQuad">
                  <div className="matrixQuadHeader">
                    <h2 className="matrixQuadTitle">{QUAD_META[q].label}</h2>
                    <span className="pill">0</span>
                  </div>
                  <div className="matrixQuadBody">
                    <TaskSkeleton />
                    <TaskSkeleton />
                  </div>
                </div>
              ))}
            </div>
          </main>
          <CollapsibleFilter label="Filter">
            <FilterPanelContent totalCount={0} visibleCount={0} projects={[]} tags={[]} />
          </CollapsibleFilter>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <Navbar
        subtitle={
          saving ? "Eisenhower Matrix · Saving…" : "Eisenhower Matrix · Important vs Urgent"
        }
      />
      <div className="pageWithFilter">
        <main className="pageMain">
          <div className="matrixToolbar">
            {hasActiveFilters && (
              <button
                type="button"
                className="matrixClearFilters"
                onClick={resetFilters}
              >
                Clear filters
              </button>
            )}
            <span className="matrixLegend" aria-hidden>
              <span title="Important">★</span> Important &nbsp;
              <span title="Urgent">!</span> Urgent
            </span>
          </div>

          <DndContext
            sensors={sensors}
            onDragOver={handleDragOver}
            onDragEnd={handleDragEnd}
          >
            <div
              className={`matrix2x2 ${expandedQuad ? "matrix2x2--expanded" : ""}`}
              role="region"
              aria-label="Eisenhower Matrix"
            >
              {quadrantOrder.map((q) => (
                <MatrixQuadrant
                  key={q}
                  quad={q}
                  tasks={byQuad[q]}
                  isOver={overId === QUAD_PREFIX + q}
                  isExpanded={expandedQuad === q}
                  isCollapsed={expandedQuad !== null && expandedQuad !== q}
                  onHeaderClick={handleQuadrantHeaderClick}
                  callbacks={taskCallbacks}
                  quadrantOptions={quadrantOptions}
                />
              ))}
            </div>
          </DndContext>
        </main>
        <CollapsibleFilter label="Filter">
          <FilterPanelContent
            totalCount={tasks.length}
            visibleCount={visibleTasks.length}
            projects={projects}
            tags={tags}
          />
        </CollapsibleFilter>
      </div>
    </div>
  );
}
