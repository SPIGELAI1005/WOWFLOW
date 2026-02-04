import { Task } from "./types";

export type GanttZoom = "day" | "week" | "month";

export interface GanttItem {
  task: Task;
  start: Date;
  end: Date;
  isMilestone: boolean;
}

export function parseDate(s?: string): Date | null {
  if (!s) return null;
  const d = new Date(s);
  return isNaN(d.getTime()) ? null : d;
}

/** Get start/end for a task. If only dueAt, treat as milestone (start = end). */
export function getTaskStartEnd(task: Task): GanttItem | null {
  const due = parseDate(task.dueAt);
  const start = parseDate(task.startAt) ?? due;
  if (!due) return null;
  if (!start) return null;
  const startTime = start.getTime();
  const endTime = due.getTime();
  const isMilestone = !task.startAt || startTime === endTime;
  return {
    task,
    start: startTime <= endTime ? start : due,
    end: due,
    isMilestone,
  };
}

export function isWeekend(d: Date): boolean {
  const day = d.getDay();
  return day === 0 || day === 6;
}

/** Start of day (local) for a date. */
export function startOfDay(d: Date): Date {
  const out = new Date(d);
  out.setHours(0, 0, 0, 0);
  return out;
}

/** End of day (local). */
export function endOfDay(d: Date): Date {
  const out = new Date(d);
  out.setHours(23, 59, 59, 999);
  return out;
}

/** Full year timeline: 12 months, 52 weeks, or all days (365/366) of the current year. */
export function getFullYearRange(zoom: GanttZoom, year?: number): { start: Date; end: Date } {
  const y = year ?? new Date().getFullYear();
  const start = startOfDay(new Date(y, 0, 1)); // Jan 1
  let end: Date;
  if (zoom === "month") {
    end = endOfDay(new Date(y, 11, 31)); // Dec 31
  } else if (zoom === "week") {
    end = new Date(y, 0, 1);
    end.setDate(end.getDate() + 52 * 7 - 1);
    end = endOfDay(end); // 52 weeks from Jan 1
  } else {
    // day: full calendar year
    end = endOfDay(new Date(y, 11, 31));
  }
  return { start, end };
}

/** Compute timeline range from items with padding (e.g. 2 weeks before min, 2 months after max). */
export function getTimelineRange(items: GanttItem[], zoom: GanttZoom): { start: Date; end: Date } {
  const now = new Date();
  let start = new Date(now);
  let end = new Date(now);
  if (items.length > 0) {
    const minStart = items.reduce((acc, i) => (i.start < acc ? i.start : acc), items[0].start);
    const maxEnd = items.reduce((acc, i) => (i.end > acc ? i.end : acc), items[0].end);
    start = new Date(minStart);
    end = new Date(maxEnd);
  }
  const padStart = zoom === "day" ? 7 : zoom === "week" ? 2 : 1;
  const padEnd = zoom === "day" ? 14 : zoom === "week" ? 8 : 3;
  start.setDate(start.getDate() - padStart * (zoom === "month" ? 30 : zoom === "week" ? 7 : 1));
  end.setDate(end.getDate() + padEnd * (zoom === "month" ? 30 : zoom === "week" ? 7 : 1));
  start = startOfDay(start);
  end = endOfDay(end);
  if (end <= start) end.setDate(start.getDate() + 30);
  return { start, end };
}

export interface TimelineTick {
  date: Date;
  label: string;
  isWeekend: boolean;
  isFirstOfMonth?: boolean;
}

/** Generate ticks for the timeline header and grid. */
export function getTimelineTicks(
  rangeStart: Date,
  rangeEnd: Date,
  zoom: GanttZoom
): TimelineTick[] {
  const ticks: TimelineTick[] = [];
  const cur = new Date(startOfDay(rangeStart));
  const end = new Date(rangeEnd);

  if (zoom === "day") {
    while (cur <= end) {
      ticks.push({
        date: new Date(cur),
        label: cur.getDate().toString(),
        isWeekend: isWeekend(cur),
        isFirstOfMonth: cur.getDate() === 1,
      });
      cur.setDate(cur.getDate() + 1);
    }
  } else if (zoom === "week") {
    while (cur <= end) {
      const weekStart = new Date(cur);
      const weekEnd = new Date(cur);
      weekEnd.setDate(weekEnd.getDate() + 6);
      const label = `W${getWeekNumber(weekStart)}`;
      ticks.push({
        date: new Date(cur),
        label,
        isWeekend: false,
        isFirstOfMonth: cur.getDate() <= 7,
      });
      cur.setDate(cur.getDate() + 7);
    }
  } else {
    while (cur <= end) {
      ticks.push({
        date: new Date(cur),
        label: cur.toLocaleDateString(undefined, { month: "short" }),
        isWeekend: false,
        isFirstOfMonth: true,
      });
      cur.setMonth(cur.getMonth() + 1);
      cur.setDate(1);
    }
  }
  return ticks;
}

function getWeekNumber(d: Date): number {
  const first = new Date(d.getFullYear(), 0, 1);
  const days = Math.floor((d.getTime() - first.getTime()) / (24 * 60 * 60 * 1000));
  return Math.ceil((days + first.getDay() + 1) / 7);
}

/** Convert a date to horizontal position (0..1 or pixels). */
export function dateToPosition(
  date: Date,
  rangeStart: Date,
  rangeEnd: Date,
  widthPx: number
): number {
  const start = rangeStart.getTime();
  const end = rangeEnd.getTime();
  const t = (date.getTime() - start) / (end - start);
  return Math.max(0, Math.min(1, t)) * widthPx;
}

/** Convert horizontal position (px) to date. */
export function positionToDate(
  xPx: number,
  widthPx: number,
  rangeStart: Date,
  rangeEnd: Date
): Date {
  const t = xPx / widthPx;
  const time = rangeStart.getTime() + t * (rangeEnd.getTime() - rangeStart.getTime());
  return new Date(time);
}

/** Format duration in days. */
export function formatDurationDays(start: Date, end: Date): string {
  const days = Math.round((end.getTime() - start.getTime()) / (24 * 60 * 60 * 1000));
  if (days <= 0) return "Due date";
  if (days === 1) return "1 day";
  return `${days} days`;
}

/** Format date for tooltip. */
export function formatDateForTooltip(d: Date): string {
  return d.toLocaleDateString(undefined, {
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

/** Pixel width per tick for timeline (for day: per day, week: per week, month: per month). */
export const TICK_WIDTH_PX: Record<GanttZoom, number> = {
  day: 28,
  week: 72,
  month: 100,
};
