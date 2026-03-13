export type TaskStatus = "BACKLOG" | "INBOX" | "NOW" | "NEXT" | "LATER" | "DONE";
export type GovernanceGate = "GATE_1" | "GATE_2" | "GATE_3" | "GATE_4" | "GATE_5" | "GATE_6";
export type GovernanceDecision = "PROCEED" | "HOLD" | "REFINE" | "REJECT" | "ESCALATE";
export type GovernanceRiskLevel = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";

export interface GovernanceEvaluation {
  strategicFit: number;
  replacementValue: number;
  businessCaseImpact: number;
  dataComplianceReadiness: number;
  operationalViability: number;
}

export interface GovernanceEvidence {
  ownerNominated: boolean;
  architectureFitConfirmed: boolean;
  dataClassificationCompleted: boolean;
  legalSecurityReviewed: boolean;
  testEvidenceReady: boolean;
  supportModelDefined: boolean;
}

export interface GovernanceApprovalRecord {
  id: string;
  gate: GovernanceGate;
  decision: GovernanceDecision;
  approverRole: string;
  approverName: string;
  rationale: string;
  createdAt: string;
}

export interface GovernanceLifecycle {
  businessCapability?: string;
  epic?: string;
  feature?: string;
  userStory?: string;
  painPoint?: string;
  replacementTarget?: string;
  expectedImpact?: string;
  targetUsers?: string;
  locations?: string;
  riskLevel: GovernanceRiskLevel;
  currentGate: GovernanceGate;
  evaluation: GovernanceEvaluation;
  evidence: GovernanceEvidence;
  approvals: GovernanceApprovalRecord[];
  gateUpdatedAt: string;
}

export interface Task {
  id: string;
  title: string;
  notes?: string;
  status: TaskStatus;
  order: number;

  // Eisenhower
  important: boolean;
  urgent: boolean;

  // Optional scheduling
  startAt?: string; // ISO
  dueAt?: string; // ISO

  project?: string;
  tags?: string[];
  governance?: GovernanceLifecycle;

  createdAt: string; // ISO
  updatedAt: string; // ISO
}

export interface TaskStore {
  version: 1;
  updatedAt: string;
  tasks: Task[];
}

export const STATUSES: TaskStatus[] = ["INBOX", "NOW", "NEXT", "LATER", "DONE", "BACKLOG"];

export const STATUS_LABEL: Record<TaskStatus, string> = {
  BACKLOG: "Backlog",
  INBOX: "Inbox",
  NOW: "Now",
  NEXT: "Next",
  LATER: "Later",
  DONE: "Done",
};

export const statusToMdHeading: Record<TaskStatus, string> = {
  BACKLOG: "BACKLOG (not yet triaged)",
  NOW: "NOW (today)",
  NEXT: "NEXT (soon)",
  LATER: "LATER (someday)",
  INBOX: "INBOX (uncategorized)",
  DONE: "DONE (completed)",
};

export const GOVERNANCE_GATES: GovernanceGate[] = [
  "GATE_1",
  "GATE_2",
  "GATE_3",
  "GATE_4",
  "GATE_5",
  "GATE_6",
];

export const GOVERNANCE_GATE_LABELS: Record<GovernanceGate, string> = {
  GATE_1: "Gate 1 · Idea Collection & Evaluation",
  GATE_2: "Gate 2 · Feasibility and Risk Check",
  GATE_3: "Gate 3 · Development Approval",
  GATE_4: "Gate 4 · Pre-release Review",
  GATE_5: "Gate 5 · Release Decision",
  GATE_6: "Gate 6 · Post Go-live Review",
};

export const GOVERNANCE_DECISION_LABELS: Record<GovernanceDecision, string> = {
  PROCEED: "Proceed",
  HOLD: "Hold",
  REFINE: "Refine",
  REJECT: "Reject",
  ESCALATE: "Escalate",
};
