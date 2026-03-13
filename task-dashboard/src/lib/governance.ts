import type {
  GovernanceDecision,
  GovernanceEvaluation,
  GovernanceEvidence,
  GovernanceGate,
  GovernanceLifecycle,
  GovernanceRiskLevel,
  Task,
} from "./types";
import { GOVERNANCE_GATES } from "./types";

const evaluationWeights: GovernanceEvaluation = {
  strategicFit: 0.25,
  replacementValue: 0.2,
  businessCaseImpact: 0.25,
  dataComplianceReadiness: 0.15,
  operationalViability: 0.15,
};

function createDefaultEvaluation(): GovernanceEvaluation {
  return {
    strategicFit: 3,
    replacementValue: 3,
    businessCaseImpact: 3,
    dataComplianceReadiness: 3,
    operationalViability: 3,
  };
}

function createDefaultEvidence(): GovernanceEvidence {
  return {
    ownerNominated: false,
    architectureFitConfirmed: false,
    dataClassificationCompleted: false,
    legalSecurityReviewed: false,
    testEvidenceReady: false,
    supportModelDefined: false,
  };
}

export function createDefaultGovernanceLifecycle(): GovernanceLifecycle {
  const now = new Date().toISOString();
  return {
    riskLevel: "MEDIUM",
    currentGate: "GATE_1",
    evaluation: createDefaultEvaluation(),
    evidence: createDefaultEvidence(),
    approvals: [],
    gateUpdatedAt: now,
  };
}

export function withGovernance(task: Task): Task {
  return task.governance ? task : { ...task, governance: createDefaultGovernanceLifecycle() };
}

export function clampScore(value: number): number {
  if (!Number.isFinite(value)) return 1;
  return Math.max(1, Math.min(5, Math.round(value)));
}

export function getEvaluationScore(evaluation: GovernanceEvaluation): number {
  const weighted =
    evaluation.strategicFit * evaluationWeights.strategicFit +
    evaluation.replacementValue * evaluationWeights.replacementValue +
    evaluation.businessCaseImpact * evaluationWeights.businessCaseImpact +
    evaluation.dataComplianceReadiness * evaluationWeights.dataComplianceReadiness +
    evaluation.operationalViability * evaluationWeights.operationalViability;
  return Math.round(weighted * 100) / 100;
}

export function getRiskMultiplier(riskLevel: GovernanceRiskLevel): number {
  const map: Record<GovernanceRiskLevel, number> = {
    LOW: 1,
    MEDIUM: 0.95,
    HIGH: 0.85,
    CRITICAL: 0.7,
  };
  return map[riskLevel];
}

export function getPriorityIndex(task: Task): number {
  const governance = task.governance ?? createDefaultGovernanceLifecycle();
  return Math.round(getEvaluationScore(governance.evaluation) * getRiskMultiplier(governance.riskLevel) * 100) / 100;
}

export function getNextGate(currentGate: GovernanceGate): GovernanceGate | null {
  const idx = GOVERNANCE_GATES.indexOf(currentGate);
  if (idx < 0 || idx >= GOVERNANCE_GATES.length - 1) return null;
  return GOVERNANCE_GATES[idx + 1];
}

export function canAdvanceGate(governance: GovernanceLifecycle): boolean {
  const { evidence, currentGate } = governance;
  if (currentGate === "GATE_1") return evidence.ownerNominated;
  if (currentGate === "GATE_2")
    return evidence.ownerNominated && evidence.architectureFitConfirmed && evidence.dataClassificationCompleted;
  if (currentGate === "GATE_3") return evidence.legalSecurityReviewed;
  if (currentGate === "GATE_4") return evidence.testEvidenceReady && evidence.supportModelDefined;
  if (currentGate === "GATE_5") return evidence.testEvidenceReady && evidence.supportModelDefined;
  return true;
}

export function shouldBlockByDecision(decision: GovernanceDecision): boolean {
  return decision === "HOLD" || decision === "REJECT" || decision === "ESCALATE";
}
