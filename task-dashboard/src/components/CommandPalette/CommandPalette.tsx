"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { useFilter } from "@/context/FilterContext";
import type { Task, TaskStatus, TaskStore } from "@/lib/types";
import { STATUS_LABEL, STATUSES } from "@/lib/types";
import { taskShortId } from "@/lib/taskUtils";
import { dueToday, dueTomorrow, dueNextWeek } from "@/lib/taskUtils";
import { getStorageItem, setStorageItem } from "@/lib/storage";
import { createDefaultGovernanceLifecycle } from "@/lib/governance";

const THEME_STORAGE_KEY = "wowflow-theme";
const LEGACY_THEME_STORAGE_KEYS = ["cofe-theme"];
type Theme = "light" | "dark" | "system";

export interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  query: string;
  setQuery: (q: string) => void;
  inputRef?: React.RefObject<HTMLInputElement | null>;
  /** Called with the keydown handler so the parent input can forward keys when open */
  registerKeyHandler?: (handler: ((e: React.KeyboardEvent) => void) | null) => void;
}

function applyTheme(theme: Theme) {
  const root = document.documentElement;
  if (theme === "system") root.removeAttribute("data-theme");
  else root.setAttribute("data-theme", theme);
}

function cycleTheme(): Theme {
  const current = (typeof window !== "undefined"
    ? getStorageItem([THEME_STORAGE_KEY, ...LEGACY_THEME_STORAGE_KEYS])
    : null) as Theme | null;
  const theme = current ?? "system";
  const next: Theme = theme === "system" ? "light" : theme === "light" ? "dark" : "system";
  setStorageItem(THEME_STORAGE_KEY, next, LEGACY_THEME_STORAGE_KEYS);
  applyTheme(next);
  return next;
}

const VIEWS = [
  { href: "/governance", label: "Governance Overview" },
  { href: "/", label: "Kanban List" },
  { href: "/matrix", label: "Eisenhower Matrix" },
  { href: "/gantt", label: "Gantt Chart" },
] as const;

type ListItem =
  | { type: "action"; id: string; label: string; keywords?: string }
  | { type: "view"; id: string; href: string; label: string }
  | { type: "savedView"; id: string; viewId: string; label: string }
  | { type: "task"; id: string; task: Task }
  | { type: "separator" }
  | { type: "taskAction"; id: string; label: string; taskId: string };

function filterItems(query: string | undefined, items: ListItem[]): ListItem[] {
  const qStr = (query ?? "").trim();
  if (!qStr) return items;
  const q = qStr.toLowerCase();
  return items.filter((item) => {
    if (item.type === "separator") return true;
    if (item.type === "task") {
      const t = item.task;
      return (
        t.title.toLowerCase().includes(q) ||
        (t.project?.toLowerCase().includes(q)) ||
        (t.tags?.some((tag) => tag.toLowerCase().includes(q))) ||
        taskShortId(t).toLowerCase().includes(q)
      );
    }
    if (item.type === "action" && item.keywords)
      return item.label.toLowerCase().includes(q) || item.keywords.toLowerCase().includes(q);
    if (item.type === "action") return item.label.toLowerCase().includes(q);
    if (item.type === "view") return item.label.toLowerCase().includes(q);
    if (item.type === "savedView") return item.label.toLowerCase().includes(q);
    if (item.type === "taskAction") return item.label.toLowerCase().includes(q);
    return true;
  });
}

export function CommandPalette({
  open,
  onClose,
  query,
  setQuery,
  inputRef: externalInputRef,
  registerKeyHandler,
}: CommandPaletteProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [mode, setMode] = useState<"main" | "task">("main");
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [store, setStore] = useState<TaskStore | null>(null);
  const [createTitle, setCreateTitle] = useState("");
  const [createMode, setCreateMode] = useState(false);
  const internalInputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const router = useRouter();
  const { savedViews, applySavedView } = useFilter();

  const close = useCallback(() => {
    onClose();
    setQuery("");
    setSelectedIndex(0);
    setMode("main");
    setSelectedTask(null);
    setCreateMode(false);
    setCreateTitle("");
  }, [onClose, setQuery]);

  useEffect(() => {
    if (open) {
      fetch("/api/tasks")
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data?.version === 1 && Array.isArray(data.tasks)) setStore(data);
          else setStore(null);
        })
        .catch(() => setStore(null));
    }
  }, [open]);

  useEffect(() => {
    if (open) {
      const timer = window.setTimeout(() => {
        (externalInputRef?.current ?? internalInputRef.current)?.focus();
      }, 0);
      return () => window.clearTimeout(timer);
    }
  }, [open, externalInputRef]);

  const mainItems = useMemo((): ListItem[] => {
    const items: ListItem[] = [
      { type: "action", id: "create", label: "Create task", keywords: "new add" },
      { type: "action", id: "theme", label: "Toggle theme", keywords: "dark light" },
      ...VIEWS.map((v) => ({ type: "view" as const, id: v.href, href: v.href, label: v.label })),
      ...savedViews.map((v) => ({
        type: "savedView" as const,
        id: `view-${v.id}`,
        viewId: v.id,
        label: `Apply view: ${v.name}`,
      })),
      { type: "separator" },
    ];
    const tasks = store?.tasks ?? [];
    tasks.forEach((task) => {
      items.push({ type: "task", id: task.id, task });
    });
    return items;
  }, [store, savedViews]);

  const flatTaskActionItems = useMemo(() => {
    if (!selectedTask) return [];
    const t = selectedTask;
    const items: ListItem[] = [
      { type: "taskAction", id: "important", label: t.important ? "Remove important" : "Mark important", taskId: t.id },
      { type: "taskAction", id: "urgent", label: t.urgent ? "Remove urgent" : "Mark urgent", taskId: t.id },
      ...STATUSES.map((s) => ({
        type: "taskAction" as const,
        id: `move-${s}`,
        label: `Move to ${STATUS_LABEL[s]}`,
        taskId: t.id,
      })),
      { type: "taskAction", id: "due-today", label: "Set due: Today", taskId: t.id },
      { type: "taskAction", id: "due-tomorrow", label: "Set due: Tomorrow", taskId: t.id },
      { type: "taskAction", id: "due-nextweek", label: "Set due: Next week", taskId: t.id },
      { type: "taskAction", id: "due-clear", label: "Clear due date", taskId: t.id },
    ];
    return items;
  }, [selectedTask]);

  const displayedItems = useMemo(() => {
    if (mode === "task") return filterItems(query, flatTaskActionItems);
    const filtered = filterItems(query, mainItems);
    return filtered.filter((i) => i.type !== "separator");
  }, [mode, query, mainItems, flatTaskActionItems]);

  const selectables = useMemo(
    () => displayedItems.filter((i) => i.type !== "separator") as ListItem[],
    [displayedItems]
  );

  const clampedSelectedIndex = Math.min(
    Math.max(0, selectedIndex),
    Math.max(0, selectables.length - 1)
  );

  const runAction = useCallback(
    (item: ListItem) => {
      if (item.type === "separator") return;
      if (item.type === "action") {
        if (item.id === "create") {
          setCreateMode(true);
          setCreateTitle(query.trim() || "");
          return;
        }
        if (item.id === "theme") {
          cycleTheme();
          close();
          return;
        }
      }
      if (item.type === "view") {
        router.push(item.href);
        close();
        return;
      }
      if (item.type === "savedView") {
        applySavedView(item.viewId);
        close();
        return;
      }
      if (item.type === "task") {
        setSelectedTask(item.task);
        setMode("task");
        setQuery("");
        setSelectedIndex(0);
        return;
      }
      if (item.type === "taskAction" && store && selectedTask) {
        const taskId = item.taskId;
        const nextTasks = store.tasks.map((t) => {
          if (t.id !== taskId) return t;
          const updated = { ...t, updatedAt: new Date().toISOString() };
          if (item.id === "important") return { ...updated, important: !t.important };
          if (item.id === "urgent") return { ...updated, urgent: !t.urgent };
          if (item.id.startsWith("move-")) {
            const status = item.id.replace("move-", "") as TaskStatus;
            return { ...updated, status };
          }
          if (item.id === "due-today") return { ...updated, dueAt: dueToday() };
          if (item.id === "due-tomorrow") return { ...updated, dueAt: dueTomorrow() };
          if (item.id === "due-nextweek") return { ...updated, dueAt: dueNextWeek() };
          if (item.id === "due-clear") return { ...updated, dueAt: undefined };
          return updated;
        });
        const nextStore: TaskStore = { ...store, tasks: nextTasks, updatedAt: new Date().toISOString() };
        setStore(nextStore);
        fetch("/api/tasks", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(nextStore),
        }).then(() => {});
        setSelectedTask(nextTasks.find((t) => t.id === taskId) ?? null);
        close();
      }
    },
    [store, selectedTask, query, router, applySavedView, close, setQuery]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Escape") {
        if (createMode) {
          setCreateMode(false);
          setCreateTitle("");
          e.preventDefault();
          return;
        }
        if (mode === "task") {
          setMode("main");
          setSelectedTask(null);
          setQuery("");
          setSelectedIndex(0);
          e.preventDefault();
          return;
        }
        close();
        e.preventDefault();
        return;
      }
      if (createMode) {
        if (e.key === "Enter" && createTitle.trim()) {
          e.preventDefault();
          const title = createTitle.trim();
          const newTask: Task = {
            id: typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `task-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`,
            title,
            status: "INBOX",
            order: (store?.tasks?.length ?? 0),
            important: false,
            urgent: false,
            governance: createDefaultGovernanceLifecycle(),
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };
          const nextTasks = [...(store?.tasks ?? []), newTask];
          const nextStore: TaskStore = {
            version: 1,
            updatedAt: new Date().toISOString(),
            tasks: nextTasks,
          };
          setStore(nextStore);
          fetch("/api/tasks", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(nextStore),
          }).then(() => {});
          router.push("/");
          close();
        }
        return;
      }
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIndex((i) => Math.min(i + 1, selectables.length - 1));
        return;
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIndex((i) => Math.max(0, i - 1));
        return;
      }
      if (e.key === "Enter") {
        const item = selectables[clampedSelectedIndex];
        if (item) {
          e.preventDefault();
          runAction(item);
        }
      }
    },
    [createMode, createTitle, store, mode, selectables, clampedSelectedIndex, runAction, close, router, setQuery]
  );

  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    const selected = el.querySelector("[data-selected]");
    selected?.scrollIntoView({ block: "nearest" });
  }, [clampedSelectedIndex, displayedItems]);

  useEffect(() => {
    if (!registerKeyHandler) return;
    registerKeyHandler(handleKeyDown);
    return () => registerKeyHandler(null);
  }, [registerKeyHandler, handleKeyDown]);

  if (!open) return null;

  return (
    <div
      className="commandPaletteDropdown"
      role="dialog"
      aria-label="Command palette"
      onKeyDown={handleKeyDown}
    >
      <div className="commandPalette">
        {createMode ? (
          <div className="commandPaletteHeader">
            <label htmlFor="command-palette-create" className="commandPaletteLabel">
              New task title
            </label>
            <input
              id="command-palette-create"
              type="text"
              className="commandPaletteInput"
              value={createTitle}
              onChange={(e) => setCreateTitle(e.target.value)}
              placeholder="Enter title and press Enter"
              ref={internalInputRef}
              autoFocus
            />
          </div>
        ) : (
          <>
            {mode === "task" && selectedTask && (
              <div className="commandPaletteHeader">
                <button
                  type="button"
                  className="commandPaletteBack"
                  onClick={() => {
                    setMode("main");
                    setSelectedTask(null);
                    setQuery("");
                    setSelectedIndex(0);
                  }}
                >
                  ← Back
                </button>
              </div>
            )}
            <div
              ref={listRef}
              id="command-palette-list"
              className="commandPaletteList"
              role="listbox"
              aria-label="Commands"
            >
              {selectables.length === 0 ? (
                <div className="commandPaletteEmpty">No results</div>
              ) : (
                selectables.map((item, i) => {
                  if (item.type === "separator") return null;
                  const id = `cmd-${i}`;
                  const selected = i === clampedSelectedIndex;
                  return (
                    <div
                      key={item.type === "task" ? item.task.id : item.id}
                      id={id}
                      role="option"
                      aria-selected={selected}
                      data-selected={selected ? "true" : undefined}
                      className={`commandPaletteItem ${selected ? "commandPaletteItem--selected" : ""}`}
                      onMouseEnter={() => setSelectedIndex(i)}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        runAction(item);
                      }}
                    >
                      {item.type === "action" && <span>{item.label}</span>}
                      {item.type === "view" && <span>{item.label}</span>}
                      {item.type === "savedView" && <span>{item.label}</span>}
                      {item.type === "task" && (
                        <span className="commandPaletteTask">
                          <span className="commandPaletteTaskTitle">{item.task.title}</span>
                          <span className="commandPaletteTaskId">{taskShortId(item.task)}</span>
                        </span>
                      )}
                      {item.type === "taskAction" && <span>{item.label}</span>}
                    </div>
                  );
                })
              )}
            </div>
            <div className="commandPaletteFooter">
              <kbd>↑↓</kbd> Navigate <kbd>Enter</kbd> Select <kbd>Esc</kbd> Close
              {mode === "task" && " · "}
              {mode === "task" && <kbd>Esc</kbd>}
              {mode === "task" && " Back"}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
