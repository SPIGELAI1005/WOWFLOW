"use client";

import { useEffect, useMemo, useState } from "react";
import { Navbar } from "@/components/Navbar";
import { Task, TaskStore } from "@/lib/types";

function parseDate(s?: string): Date | null {
  if (!s) return null;
  const d = new Date(s);
  return isNaN(d.getTime()) ? null : d;
}

export default function GanttPage() {
  const [store, setStore] = useState<TaskStore | null>(null);

  useEffect(() => {
    fetch("/api/tasks")
      .then((r) => r.json())
      .then(setStore);
  }, []);

  const items = useMemo(() => {
    if (!store) return [] as { task: Task; start: Date; end: Date }[];
    const out: { task: Task; start: Date; end: Date }[] = [];
    for (const t of store.tasks) {
      const due = parseDate(t.dueAt);
      const start = parseDate(t.startAt) || (due ? new Date(due.getTime() - 24 * 3600 * 1000) : null);
      if (!due || !start) continue;
      out.push({ task: t, start, end: due });
    }
    return out.sort((a, b) => a.start.getTime() - b.start.getTime());
  }, [store]);

  if (!store) return <div style={{ padding: 16 }}>Loading…</div>;

  return (
    <div className="container">
      <Navbar
        title="Gantt (simple)"
        subtitle={
          <>
            Shows tasks with <span className="kbd">startAt</span> + <span className="kbd">dueAt</span>.
          </>
        }
      />

      {items.length === 0 ? (
        <div className="small" style={{ marginTop: 14 }}>
          No scheduled tasks yet. Add <span className="kbd">startAt</span> and <span className="kbd">dueAt</span> in <span className="kbd">tasks.json</span>.
        </div>
      ) : (
        <div style={{ marginTop: 14, display: "flex", flexDirection: "column", gap: 10 }}>
          {items.map(({ task, start, end }) => (
            <div key={task.id} className="card" style={{ padding: 12 }}>
              <div style={{ fontWeight: 700 }}>{task.title}</div>
              <div className="small" style={{ marginTop: 6 }}>
                {start.toLocaleString()} → {end.toLocaleString()}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
