"use client";

import { useEffect, useMemo, useState } from "react";
import {
  DndContext,
  DragEndEvent,
  DragOverEvent,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Navbar } from "@/components/Navbar";
import { ProjectFilter, useProjectFilter } from "@/components/ProjectFilter";
import { STATUS_LABEL, STATUSES, Task, TaskStatus, TaskStore } from "@/lib/types";

function sortByOrder(tasks: Task[]) {
  return [...tasks].sort((a, b) => a.order - b.order);
}

export default function HomePage() {
  const [store, setStore] = useState<TaskStore | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    })
  );

  const [projectFilter, setProjectFilter] = useProjectFilter();

  useEffect(() => {
    fetch("/api/tasks")
      .then((r) => r.json())
      .then(setStore)
      .catch((e) => setError(String(e)));
  }, []);

  const projects = useMemo(() => {
    if (!store) return [] as string[];
    return store.tasks.map((t) => t.project || "").filter(Boolean);
  }, [store]);

  const filteredTasks = useMemo(() => {
    if (!store) return [] as Task[];
    if (projectFilter === "ALL") return store.tasks;
    return store.tasks.filter((t) => (t.project || "") === projectFilter);
  }, [store, projectFilter]);

  const tasksByStatus = useMemo(() => {
    const map: Record<TaskStatus, Task[]> = {
      INBOX: [],
      NOW: [],
      NEXT: [],
      LATER: [],
      DONE: [],
    };
    if (!store) return map;
    for (const t of filteredTasks) map[t.status].push(t);
    (Object.keys(map) as TaskStatus[]).forEach((s) => (map[s] = sortByOrder(map[s])));
    return map;
  }, [store, filteredTasks]);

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
      const saved = (await res.json()) as TaskStore;
      setStore(saved);
    } catch (e) {
      setError(String(e));
    } finally {
      setSaving(false);
    }
  }

  function containerOf(taskId: string, tasks: Task[]) {
    return tasks.find((t) => t.id === taskId)?.status ?? null;
  }

  function onDragOver(e: DragOverEvent) {
    if (!store) return;
    const activeId = String(e.active.id);
    const overId = e.over?.id ? String(e.over.id) : null;
    if (!overId) return;

    // overId can be a task id or a container id (status)
    const activeContainer = containerOf(activeId, store.tasks);
    const overContainer = STATUSES.includes(overId as TaskStatus)
      ? (overId as TaskStatus)
      : containerOf(overId, store.tasks);

    if (!activeContainer || !overContainer) return;
    if (activeContainer === overContainer) return;

    // Move task to new container and place at end
    const nextTasks = store.tasks.map((t) => (t.id === activeId ? { ...t, status: overContainer } : t));

    // normalize orders
    const byStatus: Record<TaskStatus, Task[]> = { INBOX: [], NOW: [], NEXT: [], LATER: [], DONE: [] };
    for (const t of nextTasks) byStatus[t.status].push(t);
    (Object.keys(byStatus) as TaskStatus[]).forEach((s) => {
      sortByOrder(byStatus[s]).forEach((t, idx) => {
        const j = nextTasks.findIndex((x) => x.id === t.id);
        nextTasks[j] = { ...nextTasks[j], order: idx };
      });
    });

    setStore({ ...store, tasks: nextTasks });
  }

  function onDragEnd(e: DragEndEvent) {
    if (!store) return;
    const activeId = String(e.active.id);
    const overId = e.over?.id ? String(e.over.id) : null;
    if (!overId) return;

    const activeContainer = containerOf(activeId, store.tasks);
    const overContainer = STATUSES.includes(overId as TaskStatus)
      ? (overId as TaskStatus)
      : containerOf(overId, store.tasks);

    if (!activeContainer || !overContainer) return;

    const nextTasks = [...store.tasks];

    if (activeContainer === overContainer) {
      const statusTasks = sortByOrder(nextTasks.filter((t) => t.status === activeContainer));
      const from = statusTasks.findIndex((t) => t.id === activeId);
      const to = statusTasks.findIndex((t) => t.id === overId);
      if (from >= 0 && to >= 0 && from !== to) {
        const reordered = arrayMove(statusTasks, from, to);
        reordered.forEach((t, idx) => {
          const j = nextTasks.findIndex((x) => x.id === t.id);
          nextTasks[j] = { ...nextTasks[j], order: idx };
        });
      }
    }

    // Normalize other statuses
    const byStatus: Record<TaskStatus, Task[]> = { INBOX: [], NOW: [], NEXT: [], LATER: [], DONE: [] };
    for (const t of nextTasks) byStatus[t.status].push(t);
    (Object.keys(byStatus) as TaskStatus[]).forEach((s) => {
      sortByOrder(byStatus[s]).forEach((t, idx) => {
        const j = nextTasks.findIndex((x) => x.id === t.id);
        nextTasks[j] = { ...nextTasks[j], order: idx };
      });
    });

    save({ ...store, tasks: nextTasks });
  }

  if (error) return <div className="container">Error: {error}</div>;
  if (!store) return <div className="container">Loading…</div>;

  return (
    <div className="container">
      <Navbar
        title="COFE Task Dashboard"
        subtitle={
          <>
            Liquid glass UI. {saving ? "Saving…" : ""}{" "}
            {projectFilter === "ALL" ? (
              <>
                <span className="kbd">drag</span> to reorder.
              </>
            ) : (
              <>
                Filtered by <span className="kbd">{projectFilter}</span> (clear filter to drag).
              </>
            )}
          </>
        }
        right={
          <ProjectFilter
            projects={projects}
            value={projectFilter}
            onChange={setProjectFilter}
            disabledReason={projectFilter === "ALL" ? undefined : "Clear filter to enable drag & drop"}
          />
        }
      />

      {projectFilter === "ALL" ? (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragOver={onDragOver}
          onDragEnd={onDragEnd}
        >
          <div className="grid4">
            {STATUSES.map((status) => (
              <Column
                key={status}
                title={STATUS_LABEL[status]}
                status={status}
                tasks={tasksByStatus[status]}
              />
            ))}
          </div>
        </DndContext>
      ) : (
        <div className="grid4">
          {STATUSES.map((status) => (
            <Column key={status} title={STATUS_LABEL[status]} status={status} tasks={tasksByStatus[status]} />
          ))}
        </div>
      )}

      <p className="small" style={{ marginTop: 14 }}>
        Source of truth is <code style={{ fontFamily: "var(--mono)" }}>tasks.json</code>, and we keep{' '}
        <code style={{ fontFamily: "var(--mono)" }}>TASKS.md</code> in sync.
      </p>
    </div>
  );
}

function Column({ title, status, tasks }: { title: string; status: TaskStatus; tasks: Task[] }) {
  return (
    <div className="card">
      <div className="cardHeader">
        <div className="cardTitle">{title}</div>
        <span className="pill">{tasks.length}</span>
      </div>
      <div className="cardBody" id={status}>
        <SortableContext items={tasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
          {tasks.length === 0 ? (
            <div className="small">Drop here</div>
          ) : (
            tasks.map((t) => <TaskCard key={t.id} task={t} />)
          )}
        </SortableContext>
      </div>
    </div>
  );
}

function TaskCard({ task }: { task: Task }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: task.id });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.7 : 1,
  } as const;

  const statusBadge = statusToBadge(task.status);

  return (
    <div ref={setNodeRef} className="task" style={style} {...attributes} {...listeners}>
      <div className="taskTitle">{task.title}</div>
      <div className="taskMeta">
        <span className={`badge ${statusBadge.className}`}>
          <span className="badgeIcon">{statusBadge.icon}</span>
          <span>{statusBadge.label}</span>
        </span>

        {task.important ? (
          <span className="badge badgeImportant">
            <span className="badgeIcon">★</span>
            <span>Important</span>
          </span>
        ) : null}

        {task.urgent ? (
          <span className="badge badgeUrgent">
            <span className="badgeIcon">!</span>
            <span>Urgent</span>
          </span>
        ) : null}
      </div>
    </div>
  );
}

function statusToBadge(status: TaskStatus): { label: string; icon: string; className: string } {
  switch (status) {
    case "INBOX":
      return { label: "Inbox", icon: "⟱", className: "badgeInbox" };
    case "NOW":
      return { label: "Now", icon: "⚡", className: "badgeNow" };
    case "NEXT":
      return { label: "Next", icon: "➜", className: "badgeNext" };
    case "LATER":
      return { label: "Later", icon: "◷", className: "badgeLater" };
    case "DONE":
      return { label: "Done", icon: "✓", className: "badgeDone" };
  }
}
