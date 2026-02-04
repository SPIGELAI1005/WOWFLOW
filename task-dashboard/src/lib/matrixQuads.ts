import type { Task } from "./types";

export type Quad = "DO" | "SCHEDULE" | "DELEGATE" | "ELIMINATE";

export const QUADS: Quad[] = ["DO", "SCHEDULE", "DELEGATE", "ELIMINATE"];

export function quadFor(task: Task): Quad {
  if (task.important && task.urgent) return "DO";
  if (task.important && !task.urgent) return "SCHEDULE";
  if (!task.important && task.urgent) return "DELEGATE";
  return "ELIMINATE";
}

export function quadToFlags(quad: Quad): { important: boolean; urgent: boolean } {
  switch (quad) {
    case "DO":
      return { important: true, urgent: true };
    case "SCHEDULE":
      return { important: true, urgent: false };
    case "DELEGATE":
      return { important: false, urgent: true };
    case "ELIMINATE":
      return { important: false, urgent: false };
  }
}

export interface QuadMeta {
  id: Quad;
  label: string;
  hint: string;
}

export const QUAD_META: Record<Quad, QuadMeta> = {
  DO: {
    id: "DO",
    label: "Do",
    hint: "Important + Urgent",
  },
  SCHEDULE: {
    id: "SCHEDULE",
    label: "Schedule",
    hint: "Important, not urgent",
  },
  DELEGATE: {
    id: "DELEGATE",
    label: "Delegate",
    hint: "Urgent, not important",
  },
  ELIMINATE: {
    id: "ELIMINATE",
    label: "Eliminate",
    hint: "Neither important nor urgent",
  },
};

export function getQuadrantOptions(): QuadMeta[] {
  return QUADS.map((q) => QUAD_META[q]);
}
