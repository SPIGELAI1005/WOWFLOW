"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { CollapsibleFilter } from "@/components/CollapsibleFilter";
import { FilterPanelContent } from "@/components/FilterPanelContent";
import { GanttBar } from "@/components/GanttBar/GanttBar";
import { GanttRow } from "@/components/GanttRow";
import { Navbar } from "@/components/Navbar";
import { TaskSkeleton } from "@/components/ui/TaskSkeleton";
import { useFilter, useVisibleTasks, useFilterOptions } from "@/context/FilterContext";
import {
  type GanttItem,
  type GanttZoom,
  getTaskStartEnd,
  getFullYearRange,
  getTimelineTicks,
  dateToPosition,
  startOfDay,
  endOfDay,
  TICK_WIDTH_PX,
} from "@/lib/ganttUtils";
import { Task, TaskStore } from "@/lib/types";

const ROW_HEIGHT = 96;
const LEFT_WIDTH_PX = 260;
const HEADER_HEIGHT = 40;
const OVERSCAN = 3;

interface GanttRowData {
  task: Task;
  item: GanttItem | null;
}

export default function GanttPage() {
  const [store, setStore] = useState<TaskStore | null>(null);
  const [saving, setSaving] = useState(false);
  const [zoom, setZoom] = useState<GanttZoom>("week");
  const scrollRef = useRef<HTMLDivElement>(null);
  const storeRef = useRef<TaskStore | null>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [scrollLeft, setScrollLeft] = useState(0);
  const [clientHeight, setClientHeight] = useState(400);
  const [clientWidth, setClientWidth] = useState(800);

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
      .catch(() => setStore({ version: 1, updatedAt: new Date().toISOString(), tasks: [] }));
  }, []);

  const tasks = store?.tasks ?? [];
  const visibleTasks = useVisibleTasks(tasks);
  const { projects, tags } = useFilterOptions(tasks);
  const { resetFilters } = useFilter();
  const hasActiveFilters = visibleTasks.length < tasks.length;

  const rows: GanttRowData[] = useMemo(() => {
    const withItems = visibleTasks.map((task) => ({
      task,
      item: getTaskStartEnd(task),
    }));
    const withDates = withItems.filter((r) => r.item !== null);
    const withoutDates = withItems.filter((r) => r.item === null);
    const sortedWithDates = withDates.sort(
      (a, b) => (a.item!.start.getTime() - b.item!.start.getTime())
    );
    return [...sortedWithDates, ...withoutDates];
  }, [visibleTasks]);

  const itemsWithDates = useMemo(
    () => rows.filter((r): r is GanttRowData & { item: GanttItem } => r.item !== null),
    [rows]
  );

  const range = useMemo(() => getFullYearRange(zoom), [zoom]);

  const ticks = useMemo(
    () => getTimelineTicks(range.start, range.end, zoom),
    [range.start, range.end, zoom]
  );

  const timelineWidthPx = useMemo(
    () => ticks.length * TICK_WIDTH_PX[zoom],
    [ticks.length, zoom]
  );

  const totalWidth = LEFT_WIDTH_PX + timelineWidthPx;
  const totalHeight = HEADER_HEIGHT + rows.length * ROW_HEIGHT;

  const visibleStart = Math.max(0, Math.floor(scrollTop / ROW_HEIGHT) - OVERSCAN);
  const visibleEnd = Math.min(
    rows.length,
    Math.ceil((scrollTop + clientHeight - HEADER_HEIGHT) / ROW_HEIGHT) + OVERSCAN
  );
  const visibleRows = rows.slice(visibleStart, visibleEnd);

  const today = useMemo(() => startOfDay(new Date()), []);
  const todayPx =
    today.getTime() >= range.start.getTime() && today.getTime() <= range.end.getTime()
      ? dateToPosition(today, range.start, range.end, timelineWidthPx)
      : null;

  const handleScroll = useCallback(() => {
    const el = scrollRef.current;
    if (el) {
      setScrollTop(el.scrollTop);
      setScrollLeft(el.scrollLeft);
    }
  }, []);

  const resizeObserver = useMemo(() => {
    if (typeof window === "undefined" || !window.ResizeObserver) return null;
    return new ResizeObserver((entries) => {
      for (const e of entries) {
        const { height, width } = e.contentRect;
        setClientHeight(height);
        setClientWidth(width);
      }
    });
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el || !resizeObserver) return;
    resizeObserver.observe(el);
    setClientHeight(el.clientHeight);
    setClientWidth(el.clientWidth);
    return () => resizeObserver.disconnect();
  }, [resizeObserver]);

  async function save(next: TaskStore) {
    setSaving(true);
    try {
      const res = await fetch("/api/tasks", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(next),
      });
      if (!res.ok) throw new Error(await res.text());
      setStore(await res.json());
    } finally {
      setSaving(false);
    }
  }

  storeRef.current = store;

  function updateTask(updater: (t: Task) => Task) {
    if (!store) return;
    const nextTasks = store.tasks.map((t) => {
      const next = updater(t);
      return next !== t ? { ...next, updatedAt: new Date().toISOString() } : t;
    });
    const next = { ...store, tasks: nextTasks };
    setStore(next);
    save(next);
  }

  /** Update task in state only (for bar drag); save on drag end. */
  function updateTaskLocal(updater: (t: Task) => Task) {
    if (!store) return;
    const nextTasks = store.tasks.map((t) => {
      const next = updater(t);
      return next !== t ? { ...next, updatedAt: new Date().toISOString() } : t;
    });
    setStore({ ...store, tasks: nextTasks });
  }

  const handleUpdateDates = useCallback((taskId: string, startAt: string, dueAt: string) => {
    updateTaskLocal((t) =>
      t.id === taskId ? { ...t, startAt, dueAt, updatedAt: new Date().toISOString() } : t
    );
  }, []);

  const handleBarDragEnd = useCallback(() => {
    setTimeout(() => {
      const current = storeRef.current;
      if (current) save(current);
    }, 0);
  }, []);

  const rowCallbacks = useMemo(
    () => ({
      onSetStartAt: (id: string, startAt: string | null) =>
        updateTask((t) => (t.id === id ? { ...t, startAt: startAt ?? undefined } : t)),
      onSetDue: (id: string, dueAt: string | null) =>
        updateTask((t) => (t.id === id ? { ...t, dueAt: dueAt ?? undefined } : t)),
    }),
    [store]
  );

  if (!store) {
    return (
      <div className="container">
        <Navbar subtitle="Gantt Chart · Loading…" />
        <div className="pageWithFilter ganttPageWithFilter">
          <div className="ganttToolbar ganttToolbar--fullWidth">
            <span className="ganttToolbar-zoom">Day</span>
            <span className="ganttToolbar-zoom">Week</span>
            <span className="ganttToolbar-zoom">Month</span>
          </div>
          <div className="ganttChartAndFilter">
            <main className="pageMain">
              <ul className="ganttList" aria-busy="true" style={{ marginTop: 0 }}>
                {[1, 2, 3, 4, 5].map((i) => (
                  <li key={i}>
                    <TaskSkeleton />
                  </li>
                ))}
              </ul>
            </main>
            <CollapsibleFilter label="Filter">
              <FilterPanelContent totalCount={0} visibleCount={0} projects={[]} tags={[]} />
            </CollapsibleFilter>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <Navbar
        subtitle={
          saving ? "Gantt Chart · Saving…" : "Gantt Chart · Tasks with start and due dates"
        }
      />
      <div className="pageWithFilter ganttPageWithFilter">
        <div className="ganttToolbar ganttToolbar--fullWidth">
          {hasActiveFilters && (
            <button
              type="button"
              className="ganttToolbar-clearFilters"
              onClick={resetFilters}
            >
              Clear filters
            </button>
          )}
          <div className="ganttToolbar-zoomGroup" role="group" aria-label="Timeline zoom">
            {(["day", "week", "month"] as const).map((z) => (
              <button
                key={z}
                type="button"
                className={`ganttToolbar-zoom ${zoom === z ? "ganttToolbar-zoom--active" : ""}`}
                onClick={() => setZoom(z)}
              >
                {z.charAt(0).toUpperCase() + z.slice(1)}
              </button>
            ))}
          </div>
        </div>

        <div className="ganttChartAndFilter">
          <main className="pageMain ganttPageMain">
          {rows.length > 0 && (
          <div
            ref={scrollRef}
            className="ganttChartScroll"
            onScroll={handleScroll}
            role="region"
            aria-label="Gantt chart"
          >
            <div
              className="ganttChartInner"
              style={{ width: totalWidth, height: totalHeight }}
            >
              {/* Timeline header */}
              <div
                className="ganttChartHeader"
                style={{
                  width: totalWidth,
                  height: HEADER_HEIGHT,
                }}
              >
                <div
                  className="ganttChartHeaderLeft"
                  style={{ width: LEFT_WIDTH_PX }}
                >
                  Task
                </div>
                <div
                  className="ganttChartHeaderRight"
                  style={{
                    width: timelineWidthPx,
                    display: "grid",
                    gridTemplateColumns: `repeat(${ticks.length}, ${TICK_WIDTH_PX[zoom]}px)`,
                  }}
                >
                  {ticks.map((tick, i) => (
                    <div
                      key={i}
                      className={`ganttChartTick ${tick.isWeekend ? "ganttChartTick--weekend" : ""}`}
                      title={tick.date.toLocaleDateString()}
                    >
                      {tick.label}
                    </div>
                  ))}
                </div>
              </div>

              {/* Weekend shading (behind rows) */}
              <div
                className="ganttChartWeekends"
                style={{
                  left: LEFT_WIDTH_PX,
                  top: HEADER_HEIGHT,
                  width: timelineWidthPx,
                  height: totalHeight - HEADER_HEIGHT,
                  display: "grid",
                  gridTemplateColumns: `repeat(${ticks.length}, ${TICK_WIDTH_PX[zoom]}px)`,
                  pointerEvents: "none",
                }}
              >
                {ticks.map((tick, i) =>
                  tick.isWeekend ? (
                    <div key={i} className="ganttChartWeekendCell" />
                  ) : (
                    <div key={i} />
                  )
                )}
              </div>

              {/* Today line */}
              {todayPx !== null && (
                <div
                  className="ganttTodayLine"
                  style={{
                    left: LEFT_WIDTH_PX + todayPx,
                    top: HEADER_HEIGHT,
                    height: totalHeight - HEADER_HEIGHT,
                  }}
                  aria-hidden
                />
              )}

              {/* Virtualized rows */}
              {visibleRows.map(({ task, item }, idx) => {
                const rowIndex = visibleStart + idx;
                const top = HEADER_HEIGHT + rowIndex * ROW_HEIGHT;
                return (
                  <div
                    key={task.id}
                    className="ganttChartRow"
                    style={{
                      position: "absolute",
                      left: 0,
                      top,
                      height: ROW_HEIGHT,
                      width: totalWidth,
                      display: "grid",
                      gridTemplateColumns: `${LEFT_WIDTH_PX}px 1fr`,
                    }}
                  >
                    <div
                      className="ganttChartRowLeft"
                      style={{ width: LEFT_WIDTH_PX }}
                    >
                      <GanttRow task={task} callbacks={rowCallbacks} />
                    </div>
                    <div
                      className="ganttChartRowRight"
                      style={{
                        width: timelineWidthPx,
                        position: "relative",
                      }}
                    >
                      {item && (
                        <GanttBar
                          item={item}
                          rangeStart={range.start}
                          rangeEnd={range.end}
                          chartWidthPx={timelineWidthPx}
                          rowHeight={ROW_HEIGHT}
                          onUpdate={handleUpdateDates}
                          onDragEnd={handleBarDragEnd}
                        />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          )}

          {rows.length === 0 ? (
            <p className="pageEmpty" role="status">
              No tasks. Add tasks from the Kanban List or adjust filters.
            </p>
          ) : null}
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
    </div>
  );
}
