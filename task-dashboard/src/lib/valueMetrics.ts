import type { GovernanceGate, Task } from "./types";

export interface GateThroughput {
  gate: GovernanceGate;
  count: number;
}

export interface GovernanceValueMetrics {
  throughputByGate: GateThroughput[];
  averageLeadDaysToGate5: number;
  adoptionRate: number;
  realizedImpactItems: number;
}

const GATES: GovernanceGate[] = ["GATE_1", "GATE_2", "GATE_3", "GATE_4", "GATE_5", "GATE_6"];

function calculateLeadDays(startIso: string, endIso: string): number {
  const start = new Date(startIso).getTime();
  const end = new Date(endIso).getTime();
  if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) return 0;
  return (end - start) / (1000 * 60 * 60 * 24);
}

export function buildGovernanceValueMetrics(tasks: Task[]): GovernanceValueMetrics {
  const throughputByGate = GATES.map((gate) => ({
    gate,
    count: tasks.filter((task) => task.governance?.currentGate === gate).length,
  }));

  const gate5OrAbove = tasks.filter((task) => {
    const gate = task.governance?.currentGate;
    return gate === "GATE_5" || gate === "GATE_6";
  });

  const leadDays = gate5OrAbove.map((task) => {
    const gate5Decision = task.governance?.approvals.find((approval) => approval.gate === "GATE_5");
    if (!gate5Decision) return 0;
    return calculateLeadDays(task.createdAt, gate5Decision.createdAt);
  });

  const averageLeadDaysToGate5 =
    leadDays.length === 0 ? 0 : Math.round((leadDays.reduce((sum, value) => sum + value, 0) / leadDays.length) * 100) / 100;

  const adoptedItems = tasks.filter((task) => task.status === "NOW" || task.status === "NEXT" || task.status === "DONE");
  const adoptionRate = tasks.length === 0 ? 0 : Math.round((adoptedItems.length / tasks.length) * 100);

  const realizedImpactItems = tasks.filter((task) => {
    const impact = task.governance?.expectedImpact?.trim();
    return Boolean(impact);
  }).length;

  return {
    throughputByGate,
    averageLeadDaysToGate5,
    adoptionRate,
    realizedImpactItems,
  };
}
