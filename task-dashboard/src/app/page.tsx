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
import { CollapsibleFilter } from "@/components/CollapsibleFilter";
import { FilterPanelContent } from "@/components/FilterPanelContent";
import { TaskCard, type TaskCardCallbacks } from "@/components/TaskCard";
import { EmptyColumn } from "@/components/ui/EmptyColumn";
import { NewTaskForm, type NewTaskPayload } from "@/components/ui/NewTaskForm";
import { TaskModal } from "@/components/ui/TaskModal";
import { TaskHoverInfo } from "@/components/ui/TaskHoverInfo";
import { TaskSkeleton } from "@/components/ui/TaskSkeleton";
import { useFilter, useVisibleTasks, useFilterOptions } from "@/context/FilterContext";
import { taskShortId } from "@/lib/taskUtils";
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

  const { filters } = useFilter();
  const [activeColumnStatus, setActiveColumnStatus] = useState<TaskStatus>("NOW");

  const [editTaskId, setEditTaskId] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/tasks")
      .then((r) => {
        if (!r.ok) throw new Error(`API ${r.status}`);
        return r.json();
      })
      .then((data) => {
        if (data && data.version === 1 && Array.isArray(data.tasks)) {
          setStore(data);
        } else {
          setStore({ version: 1, updatedAt: new Date().toISOString(), tasks: [] });
        }
      })
      .catch((e) => setError(String(e.message || e)));
  }, []);

  const tasks = store?.tasks ?? [];
  const visibleTasks = useVisibleTasks(tasks);

  const editTask = useMemo(() => {
    if (!editTaskId) return null;
    return tasks.find((t) => t.id === editTaskId) ?? null;
  }, [editTaskId, tasks]);
  const { projects, tags } = useFilterOptions(tasks);

  const tasksByStatus = useMemo(() => {
    const map: Record<TaskStatus, Task[]> = {
      BACKLOG: [],
      INBOX: [],
      NOW: [],
      NEXT: [],
      LATER: [],
      DONE: [],
    };
    for (const t of visibleTasks) map[t.status].push(t);
    (Object.keys(map) as TaskStatus[]).forEach((s) => (map[s] = sortByOrder(map[s])));
    return map;
  }, [visibleTasks]);

  const enableDrag =
    filters.projects.length === 0 && filters.tags.length === 0;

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

  function handleCreateTask(payload: NewTaskPayload) {
    if (!store) return;
    const now = new Date().toISOString();
    const statusTasks = store.tasks.filter((t) => t.status === payload.status);
    const maxOrder = statusTasks.length ? Math.max(...statusTasks.map((t) => t.order)) : -1;
    const newTask: Task = {
      id: typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `task-${Date.now()}`,
      title: payload.title,
      notes: payload.notes,
      status: payload.status,
      order: maxOrder + 1,
      important: payload.important,
      urgent: payload.urgent,
      project:
        filters.projects.length === 1 ? filters.projects[0] : undefined,
      createdAt: now,
      updatedAt: now,
    };
    const nextStore = { ...store, tasks: [...store.tasks, newTask] };
    setStore(nextStore);
    save(nextStore);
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

  function handleToggleImportant(id: string) {
    updateTask((t) => (t.id === id ? { ...t, important: !t.important } : t));
  }
  function handleToggleUrgent(id: string) {
    updateTask((t) => (t.id === id ? { ...t, urgent: !t.urgent } : t));
  }
  function handleSetDue(id: string, dueAt: string | null) {
    updateTask((t) => (t.id === id ? { ...t, dueAt: dueAt ?? undefined } : t));
  }
  function handleMove(id: string, status: TaskStatus) {
    if (!store) return;
    const nextTasks = store.tasks.map((t) =>
      t.id === id ? { ...t, status, updatedAt: new Date().toISOString() } : t
    );
    const byStatus: Record<TaskStatus, Task[]> = { BACKLOG: [], INBOX: [], NOW: [], NEXT: [], LATER: [], DONE: [] };
    for (const t of nextTasks) byStatus[t.status].push(t);
    (Object.keys(byStatus) as TaskStatus[]).forEach((s) => {
      sortByOrder(byStatus[s]).forEach((task, idx) => {
        const j = nextTasks.findIndex((x) => x.id === task.id);
        nextTasks[j] = { ...nextTasks[j], order: idx };
      });
    });
    setStore({ ...store, tasks: nextTasks });
    save({ ...store, tasks: nextTasks });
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
    const byStatus: Record<TaskStatus, Task[]> = { BACKLOG: [], INBOX: [], NOW: [], NEXT: [], LATER: [], DONE: [] };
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
    const byStatus: Record<TaskStatus, Task[]> = { BACKLOG: [], INBOX: [], NOW: [], NEXT: [], LATER: [], DONE: [] };
    for (const t of nextTasks) byStatus[t.status].push(t);
    (Object.keys(byStatus) as TaskStatus[]).forEach((s) => {
      sortByOrder(byStatus[s]).forEach((t, idx) => {
        const j = nextTasks.findIndex((x) => x.id === t.id);
        nextTasks[j] = { ...nextTasks[j], order: idx };
      });
    });

    save({ ...store, tasks: nextTasks });
  }

  if (error) {
    return (
      <div className="container pageMessage" role="alert">
        Error: {error}
      </div>
    );
  }

  if (!store) {
  return (
    <>
      <div className="pageWithFilter">
          <main className="pageMain">
        <div className="grid4">
          <div className="card">
            <div className="cardHeader">
              <div className="cardTitle">Loading</div>
              <span className="pill">0</span>
            </div>
            <div className="cardBody">
              {[1, 2, 3, 4].map((i) => (
                <TaskSkeleton key={i} />
              ))}
            </div>
          </div>
        </div>
          </main>
          <CollapsibleFilter label="Filter">
            <FilterPanelContent totalCount={0} visibleCount={0} projects={[]} tags={[]} />
          </CollapsibleFilter>
        </div>
    </>
    );
  }

  const boardColumns = (
    <div className="boardCarousel boardGrid" role="region" aria-label="Kanban columns">
      {STATUSES.map((status) => (
        <div
          key={status}
          className={`boardCarouselSlide ${status === activeColumnStatus ? "boardCarouselSlideActive" : ""}`}
          onClick={() => status !== activeColumnStatus && setActiveColumnStatus(status)}
          onKeyDown={(e) => {
            if (status === activeColumnStatus) {
              if (e.key === "ArrowLeft") {
                const i = STATUSES.indexOf(status);
                if (i > 0) {
                  e.preventDefault();
                  setActiveColumnStatus(STATUSES[i - 1]);
                }
              } else if (e.key === "ArrowRight") {
                const i = STATUSES.indexOf(status);
                if (i < STATUSES.length - 1) {
                  e.preventDefault();
                  setActiveColumnStatus(STATUSES[i + 1]);
                }
              }
            } else if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setActiveColumnStatus(status);
            }
          }}
          role={status === activeColumnStatus ? "region" : "button"}
          tabIndex={0}
          aria-label={`${STATUS_LABEL[status]} column. ${status === activeColumnStatus ? "Expanded. Use arrow keys to switch." : "Click or press Enter to expand."}`}
          aria-pressed={status === activeColumnStatus}
        >
          <Column
            title={STATUS_LABEL[status]}
            status={status}
            tasks={tasksByStatus[status]}
            onCreateTask={status === "INBOX" || status === "BACKLOG" ? handleCreateTask : undefined}
            isCollapsed={status !== activeColumnStatus}
            taskShortId={taskShortId}
            enableDrag={enableDrag}
            taskCallbacks={{
              onToggleImportant: handleToggleImportant,
              onToggleUrgent: handleToggleUrgent,
              onSetDue: handleSetDue,
              onMove: handleMove,
              onOpenDetails: (id) => setEditTaskId(id),
            }}
          />
        </div>
      ))}
    </div>
  );

  const boardContent =
    enableDrag ? (
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragOver={onDragOver}
        onDragEnd={onDragEnd}
      >
        {boardColumns}
        <div className="boardSegmentWrap">
          <BoardMobileSegment
            tasksByStatus={tasksByStatus}
            taskCallbacks={{
              onToggleImportant: handleToggleImportant,
              onToggleUrgent: handleToggleUrgent,
              onSetDue: handleSetDue,
              onMove: handleMove,
              onOpenDetails: (id) => setEditTaskId(id),
            }}
          />
        </div>
      </DndContext>
    ) : (
      <>
        {boardColumns}
        <div className="boardSegmentWrap">
          <BoardMobileSegment
            tasksByStatus={tasksByStatus}
            taskCallbacks={{
              onToggleImportant: handleToggleImportant,
              onToggleUrgent: handleToggleUrgent,
              onSetDue: handleSetDue,
              onMove: handleMove,
              onOpenDetails: (id) => setEditTaskId(id),
            }}
          />
        </div>
      </>
    );

  return (
    <div className="pageWithFilter">
      <main className="pageMain">
        {boardContent}

        <TaskModal
          open={!!editTask}
          mode="edit"
          task={editTask ?? undefined}
          onClose={() => setEditTaskId(null)}
          onSubmit={(payload) => {
            if (!editTask) return;
            updateTask((t) =>
              t.id === editTask.id
                ? {
                    ...t,
                    title: payload.title,
                    notes: payload.notes,
                    status: payload.status,
                    important: payload.important,
                    urgent: payload.urgent,
                  }
                : t
            );
            setEditTaskId(null);
          }}
        />

        <p className="small" style={{ marginTop: "var(--space-4)" }}>
          Source of truth is <code style={{ fontFamily: "var(--mono)" }}>tasks.json</code>, and we keep{" "}
          <code style={{ fontFamily: "var(--mono)" }}>TASKS.md</code> in sync.
        </p>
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
  );
}

function BoardMobileSegment({
  tasksByStatus,
  taskCallbacks,
}: {
  tasksByStatus: Record<TaskStatus, Task[]>;
  taskCallbacks?: TaskCardCallbacks;
}) {
  const [segment, setSegment] = useState<TaskStatus>("NOW");
  const tasks = tasksByStatus[segment];

  return (
    <>
      <div className="segmentedControl" role="tablist" aria-label="Kanban column">
        {STATUSES.map((s) => (
          <button
            key={s}
            type="button"
            role="tab"
            aria-selected={segment === s}
            aria-label={`Show ${STATUS_LABEL[s]} tasks`}
            className={`segmentedControlOption ${segment === s ? "segmentedControlOptionActive" : ""}`}
            onClick={() => setSegment(s)}
          >
            {STATUS_LABEL[s]}
          </button>
        ))}
      </div>
      <div className="card">
        <div className="cardHeader">
          <div className="cardTitle">{STATUS_LABEL[segment]}</div>
          <span className="pill">{tasks.length}</span>
        </div>
        <div className="cardBody">
          {tasks.length === 0 ? (
            <EmptyColumn message="No tasks in this column" />
          ) : (
            tasks.map((t) => (
              <TaskCard key={t.id} task={t} view="board" callbacks={taskCallbacks} />
            ))
          )}
        </div>
      </div>
    </>
  );
}

function SortableTaskCard({
  task,
  callbacks,
}: {
  task: Task;
  callbacks: TaskCardCallbacks;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id,
  });
  return (
    <TaskCard
      task={task}
      view="board"
      callbacks={callbacks}
      dragProps={{
        setNodeRef,
        style: { transform: CSS.Transform.toString(transform), transition },
        isDragging,
        dragHandleProps: { ...attributes, ...listeners },
      }}
    />
  );
}

function Column({
  title,
  status,
  tasks,
  onCreateTask,
  isCollapsed,
  taskShortId: getShortId,
  enableDrag,
  taskCallbacks,
}: {
  title: string;
  status: TaskStatus;
  tasks: Task[];
  onCreateTask?: (payload: NewTaskPayload) => void;
  isCollapsed?: boolean;
  taskShortId: (task: Task) => string;
  enableDrag?: boolean;
  taskCallbacks?: TaskCardCallbacks;
}) {
  const [showNewTask, setShowNewTask] = useState(false);

  return (
    <div className="card" data-status={status}>
      <div className="cardHeader">
        <h2 className="cardTitle">{title}</h2>
        <span className="pill" aria-label={`${tasks.length} tasks`}>
          {tasks.length}
        </span>
      </div>
      {isCollapsed && tasks.length > 0 ? (
        <div className="cardBubbles" aria-hidden>
          {tasks.map((t) => (
            <span
              key={t.id}
              className="taskIdBubble"
              title={`Task ${getShortId(t)}: ${t.title}`}
            >
              {getShortId(t)}
            </span>
          ))}
        </div>
      ) : null}
      <div className="cardBody" id={status} data-droppable>
        {onCreateTask != null && (
          <div className="newTaskFormWrap">
            {showNewTask ? (
              <NewTaskForm
                onSubmit={(payload) => {
                  onCreateTask(payload);
                  setShowNewTask(false);
                }}
                onCancel={() => setShowNewTask(false)}
              />
            ) : (
              <button
                type="button"
                className="newTaskFormToggle"
                onClick={() => setShowNewTask(true)}
                aria-label="Add new task"
              >
                + Add task
              </button>
            )}
          </div>
        )}
        <SortableContext items={tasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
          {tasks.length === 0 ? (
            <EmptyColumn message="Drop here" />
          ) : enableDrag && taskCallbacks ? (
            tasks.map((t) => (
              <SortableTaskCard key={t.id} task={t} callbacks={taskCallbacks} />
            ))
          ) : (
            tasks.map((t) => (
              <TaskCard key={t.id} task={t} view="board" callbacks={taskCallbacks} />
            ))
          )}
        </SortableContext>
      </div>
    </div>
  );
}
