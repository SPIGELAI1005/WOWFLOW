"use client";

import { useMemo, useState, useEffect } from "react";
import {
  GOVERNANCE_DECISION_LABELS,
  GOVERNANCE_GATE_LABELS,
  GOVERNANCE_GATES,
  GovernanceDecision,
  GovernanceGate,
  GovernanceRiskLevel,
  Task,
  TaskStore,
} from "@/lib/types";
import {
  canAdvanceGate,
  createDefaultGovernanceLifecycle,
  getEvaluationScore,
  getNextGate,
  getPriorityIndex,
  withGovernance,
} from "@/lib/governance";
import { buildGovernanceValueMetrics } from "@/lib/valueMetrics";

interface GovernanceFormState {
  approverName: string;
  approverRole: string;
  rationale: string;
  decision: GovernanceDecision;
}

const RISK_OPTIONS: GovernanceRiskLevel[] = ["LOW", "MEDIUM", "HIGH", "CRITICAL"];
const DECISION_OPTIONS: GovernanceDecision[] = ["PROCEED", "HOLD", "REFINE", "REJECT", "ESCALATE"];

export default function GovernancePage() {
  const [store, setStore] = useState<TaskStore | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [gateFilter, setGateFilter] = useState<GovernanceGate | "ALL">("ALL");
  const [riskFilter, setRiskFilter] = useState<GovernanceRiskLevel | "ALL">("ALL");
  const [search, setSearch] = useState("");
  const [form, setForm] = useState<GovernanceFormState>({
    approverName: "",
    approverRole: "WOW Steering Committee",
    rationale: "",
    decision: "PROCEED",
  });

  useEffect(() => {
    fetch("/api/tasks")
      .then((res) => {
        if (!res.ok) throw new Error(`API ${res.status}`);
        return res.json();
      })
      .then((data) => {
        if (!data || data.version !== 1 || !Array.isArray(data.tasks)) {
          throw new Error("Invalid payload from /api/tasks");
        }
        const normalized: TaskStore = {
          ...data,
          tasks: data.tasks.map((task: Task) => withGovernance(task)),
        };
        setStore(normalized);
        setSelectedTaskId((prev) => prev ?? normalized.tasks[0]?.id ?? null);
      })
      .catch((e) => setError(String(e.message ?? e)));
  }, []);

  async function save(nextStore: TaskStore) {
    setSaving(true);
    setError(null);
    try {
      const response = await fetch("/api/tasks", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(nextStore),
      });
      if (!response.ok) {
        const payload = await response.json().catch(() => ({ error: "Save failed" }));
        throw new Error(payload.error ?? "Save failed");
      }
      const saved = (await response.json()) as TaskStore;
      setStore(saved);
    } catch (e) {
      setError(String(e));
    } finally {
      setSaving(false);
    }
  }

  function updateTask(taskId: string, updater: (task: Task) => Task) {
    if (!store) return;
    const tasks = store.tasks.map((task) => {
      if (task.id !== taskId) return task;
      const updatedTask = updater(withGovernance(task));
      return { ...updatedTask, updatedAt: new Date().toISOString() };
    });
    const nextStore: TaskStore = { ...store, tasks, updatedAt: new Date().toISOString() };
    setStore(nextStore);
    save(nextStore);
  }

  const tasks = useMemo(() => {
    return store?.tasks.map((task) => withGovernance(task)) ?? [];
  }, [store]);

  const filteredTasks = useMemo(() => {
    const loweredSearch = search.trim().toLowerCase();
    return tasks.filter((task) => {
      const governance = task.governance ?? createDefaultGovernanceLifecycle();
      if (gateFilter !== "ALL" && governance.currentGate !== gateFilter) return false;
      if (riskFilter !== "ALL" && governance.riskLevel !== riskFilter) return false;
      if (!loweredSearch) return true;
      return (
        task.title.toLowerCase().includes(loweredSearch) ||
        (task.project ?? "").toLowerCase().includes(loweredSearch) ||
        (governance.businessCapability ?? "").toLowerCase().includes(loweredSearch)
      );
    });
  }, [tasks, gateFilter, riskFilter, search]);

  const selectedTask = filteredTasks.find((task) => task.id === selectedTaskId) ?? filteredTasks[0] ?? null;

  const metrics = useMemo(() => {
    const byGate = GOVERNANCE_GATES.map((gate) => ({
      gate,
      total: tasks.filter((task) => task.governance?.currentGate === gate).length,
    }));
    const blocked = tasks.filter((task) => {
      const lastDecision = task.governance?.approvals[task.governance.approvals.length - 1]?.decision;
      return lastDecision === "HOLD" || lastDecision === "REJECT" || lastDecision === "ESCALATE";
    }).length;
    const averageScore =
      tasks.length === 0
        ? 0
        : Math.round(
            (tasks.reduce((sum, task) => sum + getEvaluationScore(task.governance!.evaluation), 0) / tasks.length) * 100
          ) / 100;
    return { byGate, blocked, averageScore };
  }, [tasks]);
  const valueMetrics = useMemo(() => buildGovernanceValueMetrics(tasks), [tasks]);

  if (error) {
    return (
      <div className="container pageMessage" role="alert">
        Error: {error}
      </div>
    );
  }

  if (!store) {
    return (
      <div className="container pageMessage">
        Loading governance dashboard...
      </div>
    );
  }

  return (
    <div className="pageWithFilter">
      <main className="pageMain">
        <section className="card" style={{ marginBottom: "var(--space-4)" }}>
          <div className="cardHeader">
            <h1 className="cardTitle">WOWFLOW Governance Overview</h1>
            <span className="pill">{tasks.length} ideas</span>
          </div>
          <div className="cardBody">
            <p className="small">
              Portfolio view for intake, scoring, approvals, and six-gate progression from idea to value realization.
            </p>
            <div className="tabs" style={{ marginTop: "var(--space-3)" }}>
              {metrics.byGate.map((entry) => (
                <span key={entry.gate} className="chip">
                  {GOVERNANCE_GATE_LABELS[entry.gate]}: {entry.total}
                </span>
              ))}
              <span className="chip">Blocked: {metrics.blocked}</span>
              <span className="chip">Avg score: {metrics.averageScore}</span>
              <span className="chip">Lead days to Gate 5: {valueMetrics.averageLeadDaysToGate5}</span>
              <span className="chip">Adoption rate: {valueMetrics.adoptionRate}%</span>
              <span className="chip">Impact-ready ideas: {valueMetrics.realizedImpactItems}</span>
            </div>
          </div>
        </section>

        <section className="card" style={{ marginBottom: "var(--space-4)" }}>
          <div className="cardHeader">
            <h2 className="cardTitle">Post Go-live Value Review Loop</h2>
            <span className="pill">6-12 weeks</span>
          </div>
          <div className="cardBody">
            <div className="tabs">
              {valueMetrics.throughputByGate.map((entry) => (
                <span key={entry.gate} className="chip">
                  {entry.gate}: {entry.count}
                </span>
              ))}
            </div>
            <p className="small" style={{ marginTop: "var(--space-3)" }}>
              Execute value review for Gate 6 items: validate adoption, compare baseline vs realized efficiency, capture
              issues, and feed approved improvements back to Gate 1 backlog.
            </p>
          </div>
        </section>

        <section className="card" style={{ marginBottom: "var(--space-4)" }}>
          <div className="cardHeader">
            <h2 className="cardTitle">Filters</h2>
            <span className="pill">{filteredTasks.length} visible</span>
          </div>
          <div className="cardBody">
            <div className="tabs">
              <label className="small">
                Search
                <input
                  className="input"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Title, project, capability"
                  style={{ marginTop: "6px", width: "100%" }}
                />
              </label>
              <label className="small">
                Gate
                <select
                  className="select"
                  value={gateFilter}
                  onChange={(e) => setGateFilter(e.target.value as GovernanceGate | "ALL")}
                  style={{ marginTop: "6px" }}
                >
                  <option value="ALL">All gates</option>
                  {GOVERNANCE_GATES.map((gate) => (
                    <option key={gate} value={gate}>
                      {GOVERNANCE_GATE_LABELS[gate]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="small">
                Risk
                <select
                  className="select"
                  value={riskFilter}
                  onChange={(e) => setRiskFilter(e.target.value as GovernanceRiskLevel | "ALL")}
                  style={{ marginTop: "6px" }}
                >
                  <option value="ALL">All risk levels</option>
                  {RISK_OPTIONS.map((risk) => (
                    <option key={risk} value={risk}>
                      {risk}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>
        </section>

        <div className="grid4" style={{ gridTemplateColumns: "minmax(320px, 1fr) minmax(420px, 1.3fr)" }}>
          <section className="card">
            <div className="cardHeader">
              <h2 className="cardTitle">Idea Portfolio</h2>
              <span className="pill">Ranked</span>
            </div>
            <div className="cardBody">
              {filteredTasks.length === 0 ? (
                <p className="small">No ideas match the current filters.</p>
              ) : (
                filteredTasks
                  .slice()
                  .sort((a, b) => getPriorityIndex(b) - getPriorityIndex(a))
                  .map((task) => {
                    const governance = task.governance ?? createDefaultGovernanceLifecycle();
                    const selected = task.id === (selectedTask?.id ?? "");
                    const score = getEvaluationScore(governance.evaluation);
                    return (
                      <button
                        key={task.id}
                        type="button"
                        className={`taskCard ${selected ? "taskCard--selected" : ""}`}
                        onClick={() => setSelectedTaskId(task.id)}
                        style={{ width: "100%", textAlign: "left" }}
                      >
                        <div className="taskCard-mainRow">
                          <strong>{task.title}</strong>
                          <span className="pill">{governance.currentGate}</span>
                        </div>
                        <div className="small" style={{ marginTop: "6px" }}>
                          {GOVERNANCE_GATE_LABELS[governance.currentGate]}
                        </div>
                        <div className="small" style={{ marginTop: "6px" }}>
                          Risk: {governance.riskLevel} · Score: {score} · Priority index: {getPriorityIndex(task)}
                        </div>
                      </button>
                    );
                  })
              )}
            </div>
          </section>

          <section className="card">
            <div className="cardHeader">
              <h2 className="cardTitle">Evaluation and Approval</h2>
              <span className="pill">{saving ? "Saving..." : "Live"}</span>
            </div>
            <div className="cardBody">
              {!selectedTask ? (
                <p className="small">Select an idea to edit its governance data.</p>
              ) : (
                <SelectedTaskPanel
                  task={selectedTask}
                  form={form}
                  onFormChange={setForm}
                  onUpdateTask={updateTask}
                />
              )}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}

function SelectedTaskPanel({
  task,
  form,
  onFormChange,
  onUpdateTask,
}: {
  task: Task;
  form: GovernanceFormState;
  onFormChange: (form: GovernanceFormState) => void;
  onUpdateTask: (taskId: string, updater: (task: Task) => Task) => void;
}) {
  const governance = task.governance ?? createDefaultGovernanceLifecycle();
  const canMoveForward = canAdvanceGate(governance);
  const nextGate = getNextGate(governance.currentGate);
  const score = getEvaluationScore(governance.evaluation);

  function patchField<K extends keyof NonNullable<Task["governance"]>>(field: K, value: NonNullable<Task["governance"]>[K]) {
    onUpdateTask(task.id, (currentTask) => ({
      ...currentTask,
      governance: { ...governance, [field]: value },
    }));
  }

  return (
    <div className="tabs" style={{ alignItems: "stretch" }}>
      <label className="small" style={{ minWidth: "220px", flex: 1 }}>
        Business capability
        <input
          className="input"
          value={governance.businessCapability ?? ""}
          onChange={(e) => patchField("businessCapability", e.target.value)}
          placeholder="Capability area"
          style={{ marginTop: "6px", width: "100%" }}
        />
      </label>
      <label className="small" style={{ minWidth: "220px", flex: 1 }}>
        Pain point
        <input
          className="input"
          value={governance.painPoint ?? ""}
          onChange={(e) => patchField("painPoint", e.target.value)}
          placeholder="Current effort, issue, redundancy"
          style={{ marginTop: "6px", width: "100%" }}
        />
      </label>
      <label className="small" style={{ minWidth: "220px", flex: 1 }}>
        Expected impact
        <input
          className="input"
          value={governance.expectedImpact ?? ""}
          onChange={(e) => patchField("expectedImpact", e.target.value)}
          placeholder="Hours saved, quality gain, risk reduced"
          style={{ marginTop: "6px", width: "100%" }}
        />
      </label>

      <label className="small" style={{ minWidth: "180px" }}>
        Risk level
        <select
          className="select"
          value={governance.riskLevel}
          onChange={(e) => patchField("riskLevel", e.target.value as GovernanceRiskLevel)}
          style={{ marginTop: "6px" }}
        >
          {RISK_OPTIONS.map((risk) => (
            <option key={risk} value={risk}>
              {risk}
            </option>
          ))}
        </select>
      </label>

      <div className="small" style={{ width: "100%" }}>
        <strong>Weighted evaluation score:</strong> {score}
      </div>

      {(Object.keys(governance.evaluation) as (keyof typeof governance.evaluation)[]).map((metricKey) => (
        <label key={metricKey} className="small" style={{ minWidth: "180px" }}>
          {metricKey}
          <select
            className="select"
            value={governance.evaluation[metricKey]}
            onChange={(e) => {
              const nextEvaluation = { ...governance.evaluation, [metricKey]: Number(e.target.value) };
              patchField("evaluation", nextEvaluation);
            }}
            style={{ marginTop: "6px" }}
          >
            {[1, 2, 3, 4, 5].map((scoreValue) => (
              <option key={scoreValue} value={scoreValue}>
                {scoreValue}
              </option>
            ))}
          </select>
        </label>
      ))}

      <div className="small" style={{ width: "100%" }}>
        <strong>Evidence checklist</strong>
      </div>
      {(Object.keys(governance.evidence) as (keyof typeof governance.evidence)[]).map((evidenceKey) => (
        <label key={evidenceKey} className="small" style={{ minWidth: "220px" }}>
          <input
            type="checkbox"
            checked={governance.evidence[evidenceKey]}
            onChange={(e) => {
              const nextEvidence = { ...governance.evidence, [evidenceKey]: e.target.checked };
              patchField("evidence", nextEvidence);
            }}
            style={{ marginRight: "8px" }}
          />
          {evidenceKey}
        </label>
      ))}

      <div className="small" style={{ width: "100%", marginTop: "6px" }}>
        Current gate: <strong>{GOVERNANCE_GATE_LABELS[governance.currentGate]}</strong>
      </div>
      <button
        type="button"
        className="btn"
        disabled={!nextGate || !canMoveForward}
        onClick={() => {
          if (!nextGate) return;
          patchField("currentGate", nextGate);
          patchField("gateUpdatedAt", new Date().toISOString());
        }}
      >
        {nextGate ? `Advance to ${GOVERNANCE_GATE_LABELS[nextGate]}` : "Final gate reached"}
      </button>

      <div className="small" style={{ width: "100%", marginTop: "8px" }}>
        <strong>Add approval decision</strong>
      </div>
      <label className="small" style={{ minWidth: "180px" }}>
        Decision
        <select
          className="select"
          value={form.decision}
          onChange={(e) => onFormChange({ ...form, decision: e.target.value as GovernanceDecision })}
          style={{ marginTop: "6px" }}
        >
          {DECISION_OPTIONS.map((decision) => (
            <option key={decision} value={decision}>
              {GOVERNANCE_DECISION_LABELS[decision]}
            </option>
          ))}
        </select>
      </label>
      <label className="small" style={{ minWidth: "220px", flex: 1 }}>
        Approver role
        <input
          className="input"
          value={form.approverRole}
          onChange={(e) => onFormChange({ ...form, approverRole: e.target.value })}
          style={{ marginTop: "6px", width: "100%" }}
        />
      </label>
      <label className="small" style={{ minWidth: "220px", flex: 1 }}>
        Approver name
        <input
          className="input"
          value={form.approverName}
          onChange={(e) => onFormChange({ ...form, approverName: e.target.value })}
          style={{ marginTop: "6px", width: "100%" }}
        />
      </label>
      <label className="small" style={{ minWidth: "260px", flex: 1 }}>
        Rationale
        <input
          className="input"
          value={form.rationale}
          onChange={(e) => onFormChange({ ...form, rationale: e.target.value })}
          placeholder="Reason, assumptions, constraints"
          style={{ marginTop: "6px", width: "100%" }}
        />
      </label>
      <button
        type="button"
        className="btn btnPrimary"
        disabled={!form.approverName.trim() || !form.rationale.trim()}
        onClick={() => {
          const record = {
            id: `approval-${Date.now()}`,
            gate: governance.currentGate,
            decision: form.decision,
            approverRole: form.approverRole.trim(),
            approverName: form.approverName.trim(),
            rationale: form.rationale.trim(),
            createdAt: new Date().toISOString(),
          };
          patchField("approvals", [...governance.approvals, record]);
          onFormChange({ ...form, rationale: "" });
        }}
      >
        Add decision
      </button>

      <div style={{ width: "100%" }}>
        <strong className="small">Decision history</strong>
        {governance.approvals.length === 0 ? (
          <p className="small">No approvals recorded yet.</p>
        ) : (
          governance.approvals
            .slice()
            .reverse()
            .map((approval) => (
              <div key={approval.id} className="taskCard" style={{ marginTop: "8px" }}>
                <div className="small">
                  <strong>{GOVERNANCE_DECISION_LABELS[approval.decision]}</strong> at{" "}
                  {GOVERNANCE_GATE_LABELS[approval.gate]}
                </div>
                <div className="small">
                  {approval.approverRole} · {approval.approverName} · {new Date(approval.createdAt).toLocaleString()}
                </div>
                <div className="small">{approval.rationale}</div>
              </div>
            ))
        )}
      </div>
    </div>
  );
}
