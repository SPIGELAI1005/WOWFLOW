// Coffee Talk types - Daily reflection + planning hub

export type CoffeeTalkCreator = "user" | "wowflow-ai" | "openclaw";

export interface CoffeeTalkItem {
  id: string;
  text: string;
  tags?: string[];
  relatedTaskId?: string;
  relatedProjectId?: string;
  createdBy: CoffeeTalkCreator;
  createdAt: string; // ISO
  updatedAt: string; // ISO
}

export interface CoffeeTalkTodoItem extends CoffeeTalkItem {
  // For lightweight todos that aren't full tasks yet
  isLightweight: boolean;
  // If linked to a real task, store the task ID
  taskId?: string;
}

export interface CoffeeTalkProjectItem extends CoffeeTalkItem {
  // If linked to a real project tag
  projectTag?: string;
  // Progress indicator
  completedTasks?: number;
  totalTasks?: number;
}

export interface CoffeeTalkDay {
  date: string; // ISO yyyy-mm-dd, unique key
  topNews: CoffeeTalkItem[];
  topBusinessIdeas: CoffeeTalkItem[];
  topTodos: CoffeeTalkTodoItem[];
  myProjects: CoffeeTalkProjectItem[];
  myAchievements: CoffeeTalkItem[];
  improvements: CoffeeTalkItem[];
  lessonsLearned: CoffeeTalkItem[];
  createdAt: string; // ISO
  updatedAt: string; // ISO
}

export type CoffeeTalkSectionKey =
  | "topNews"
  | "topBusinessIdeas"
  | "topTodos"
  | "myProjects"
  | "myAchievements"
  | "improvements"
  | "lessonsLearned";

export interface CoffeeTalkSectionConfig {
  key: CoffeeTalkSectionKey;
  title: string;
  description: string;
  icon: string;
}

export const COFFEE_TALK_SECTIONS: CoffeeTalkSectionConfig[] = [
  {
    key: "topNews",
    title: "TOP News",
    description: "Things worth mentioning today",
    icon: "◇",
  },
  {
    key: "topBusinessIdeas",
    title: "TOP Business Ideas",
    description: "Brainstorming and opportunities",
    icon: "○",
  },
  {
    key: "topTodos",
    title: "TOP To-Do's",
    description: "Focus tasks for today",
    icon: "▸",
  },
  {
    key: "myProjects",
    title: "My Projects",
    description: "Work in progress",
    icon: "□",
  },
  {
    key: "myAchievements",
    title: "My Achievements",
    description: "Wins and accomplishments",
    icon: "◆",
  },
  {
    key: "improvements",
    title: "How to Improve",
    description: "Areas for growth",
    icon: "△",
  },
  {
    key: "lessonsLearned",
    title: "Lessons Learned",
    description: "Insights from today",
    icon: "▽",
  },
];

// Archive preview for listing past days
export interface CoffeeTalkDayPreview {
  date: string;
  achievementCount: number;
  lessonsCount: number;
  completedTodosCount: number;
  totalTodosCount: number;
}

// Helper to generate unique IDs
export function generateCoffeeTalkId(): string {
  return `ct-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

// Helper to get today's date key
export function getTodayDateKey(): string {
  return new Date().toISOString().split("T")[0];
}

// Helper to format date for display
export function formatCoffeeTalkDate(dateKey: string): string {
  const date = new Date(dateKey + "T00:00:00");
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  if (dateKey === getTodayDateKey()) {
    return "Today";
  }
  if (dateKey === yesterday.toISOString().split("T")[0]) {
    return "Yesterday";
  }

  return date.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}
