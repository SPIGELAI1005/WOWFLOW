"use client";

import { useEffect, useMemo, useState } from "react";
import { Navbar } from "@/components/Navbar";
import { Task, TaskStore } from "@/lib/types";

type Quad = "DO" | "SCHEDULE" | "DELEGATE" | "ELIMINATE";

function quadFor(t: Task): Quad {
  if (t.important && t.urgent) return "DO";
  if (t.important && !t.urgent) return "SCHEDULE";
  if (!t.important && t.urgent) return "DELEGATE";
  return "ELIMINATE";
}

const QUAD_LABEL: Record<Quad, string> = {
  DO: "Do (Important + Urgent)",
  SCHEDULE: "Schedule (Important, not urgent)",
  DELEGATE: "Delegate (Urgent, not important)",
  ELIMINATE: "Eliminate (Neither)",
};

export default function MatrixPage() {
  const [store, setStore] = useState<TaskStore | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/tasks")
      .then((r) => r.json())
      .then(setStore)
      .catch((e) => setError(String(e)));
  }, []);

  const byQuad = useMemo(() => {
    const map: Record<Quad, Task[]> = { DO: [], SCHEDULE: [], DELEGATE: [], ELIMINATE: [] };
    if (!store) return map;
    for (const t of store.tasks) map[quadFor(t)].push(t);
    return map;
  }, [store]);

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

  function toggle(id: string, key: "important" | "urgent") {
    if (!store) return;
    const tasks = store.tasks.map((t) => (t.id === id ? { ...t, [key]: !t[key] } : t));
    save({ ...store, tasks });
  }

  if (error) return <div style={{ padding: 16 }}>Error: {error}</div>;
  if (!store) return <div style={{ padding: 16 }}>Loading…</div>;

  return (
    <div className="container">
      <Navbar title="Eisenhower Matrix" subtitle={saving ? "Saving…" : ""} />

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginTop: 14 }}>
        {(Object.keys(byQuad) as Quad[]).map((q) => (
          <div key={q} className="card">
            <div className="cardHeader">
              <div className="cardTitle">{QUAD_LABEL[q]}</div>
              <span className="pill">{byQuad[q].length}</span>
            </div>
            <div className="cardBody">
              {byQuad[q].length === 0 ? (
                <div className="small">No tasks</div>
              ) : (
                byQuad[q].map((t) => (
                  <div key={t.id} className="task">
                    <div className="taskTitle">{t.title}</div>
                    <div style={{ marginTop: 8, display: "flex", gap: 8, flexWrap: "wrap" }}>
                      <button className="tab" onClick={() => toggle(t.id, "important")}>Important: {String(t.important)}</button>
                      <button className="tab" onClick={() => toggle(t.id, "urgent")}>Urgent: {String(t.urgent)}</button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
