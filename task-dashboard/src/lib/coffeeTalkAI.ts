// Coffee Talk AI - Mock adapter for WOWFLOW AI suggestions

import type { Task } from "./types";
import type {
  CoffeeTalkItem,
  CoffeeTalkSectionKey,
  CoffeeTalkDay,
} from "./coffeeTalkTypes";
import { generateCoffeeTalkId } from "./coffeeTalkTypes";

export interface CoffeeTalkSuggestionContext {
  section: CoffeeTalkSectionKey;
  currentItems: CoffeeTalkItem[];
  tasks: Task[];
  projects: string[];
  todayDate: string;
}

export interface CoffeeTalkSuggestion {
  id: string;
  text: string;
  confidence: number; // 0-1
  reasoning?: string;
}

// Mock suggestions based on section type
const MOCK_SUGGESTIONS: Record<CoffeeTalkSectionKey, string[]> = {
  topNews: [
    "Review the latest industry trends in AI automation",
    "Check competitor updates and market movements",
    "Note any relevant tech announcements from today",
    "Review social media engagement metrics",
  ],
  topBusinessIdeas: [
    "Explore automation opportunities in current workflows",
    "Consider a new content series for audience engagement",
    "Investigate partnership opportunities with complementary services",
    "Research monetization strategies for existing projects",
  ],
  topTodos: [
    "Review and prioritize urgent tasks for today",
    "Schedule time for deep work on key projects",
    "Clear email inbox and respond to important messages",
    "Prepare for upcoming meetings or calls",
  ],
  myProjects: [
    "Document progress on current sprint goals",
    "Update project timelines and milestones",
    "Review blockers and dependencies",
    "Plan next iteration scope",
  ],
  myAchievements: [
    "Celebrate completing a challenging task",
    "Note positive feedback received today",
    "Record a milestone reached on a project",
    "Document a problem solved or bug fixed",
  ],
  improvements: [
    "Review time spent on low-priority tasks",
    "Identify distractions that impacted focus today",
    "Consider ways to streamline recurring tasks",
    "Evaluate meeting effectiveness and necessity",
  ],
  lessonsLearned: [
    "What worked well today that should be repeated?",
    "What unexpected challenges arose and how were they handled?",
    "What would you do differently if faced with today's tasks again?",
    "What new skill or knowledge was gained today?",
  ],
};

// Simulate API delay
function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Generate Coffee Talk suggestions for a section
 * This is a mock implementation - replace with real API call when available
 */
export async function generateCoffeeTalkSuggestions(
  context: CoffeeTalkSuggestionContext
): Promise<CoffeeTalkSuggestion[]> {
  // Simulate API delay
  await delay(800 + Math.random() * 400);

  const sectionSuggestions = MOCK_SUGGESTIONS[context.section] ?? [];
  const existingTexts = new Set(context.currentItems.map((i) => i.text.toLowerCase()));

  // Filter out suggestions that already exist
  const availableSuggestions = sectionSuggestions.filter(
    (s) => !existingTexts.has(s.toLowerCase())
  );

  // Return 2-3 random suggestions
  const shuffled = availableSuggestions.sort(() => Math.random() - 0.5);
  const selected = shuffled.slice(0, Math.min(3, shuffled.length));

  return selected.map((text) => ({
    id: generateCoffeeTalkId(),
    text,
    confidence: 0.7 + Math.random() * 0.25,
    reasoning: `Based on your ${context.section} patterns`,
  }));
}

/**
 * Convert a suggestion to a CoffeeTalkItem
 */
export function suggestionToItem(suggestion: CoffeeTalkSuggestion): CoffeeTalkItem {
  const now = new Date().toISOString();
  return {
    id: suggestion.id,
    text: suggestion.text,
    createdBy: "wowflow-ai",
    createdAt: now,
    updatedAt: now,
  };
}

/**
 * Generate a daily summary (mock)
 */
export async function generateDailySummary(day: CoffeeTalkDay): Promise<string> {
  await delay(600);

  const achievementCount = day.myAchievements.length;
  const lessonCount = day.lessonsLearned.length;
  const todoCount = day.topTodos.length;
  const improvementCount = day.improvements.length;

  const parts: string[] = [];

  if (achievementCount > 0) {
    parts.push(`${achievementCount} achievement${achievementCount > 1 ? "s" : ""} recorded`);
  }
  if (lessonCount > 0) {
    parts.push(`${lessonCount} lesson${lessonCount > 1 ? "s" : ""} learned`);
  }
  if (todoCount > 0) {
    parts.push(`${todoCount} task${todoCount > 1 ? "s" : ""} tracked`);
  }
  if (improvementCount > 0) {
    parts.push(`${improvementCount} improvement${improvementCount > 1 ? "s" : ""} identified`);
  }

  if (parts.length === 0) {
    return "";
  }

  return `Today: ${parts.join(", ")}.`;
}
