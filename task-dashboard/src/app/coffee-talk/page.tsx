"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import {
  CoffeeTalkSection,
  CoffeeTalkDayHeader,
  CoffeeTalkArchiveDrawer,
} from "@/components/coffee-talk";
import type {
  CoffeeTalkDay,
  CoffeeTalkItem,
  CoffeeTalkSectionKey,
  CoffeeTalkDayPreview,
} from "@/lib/coffeeTalkTypes";
import {
  COFFEE_TALK_SECTIONS,
  getTodayDateKey,
} from "@/lib/coffeeTalkTypes";
import {
  getOrCreateToday,
  getCoffeeTalkDay,
  addItemToSection,
  updateItemInSection,
  removeItemFromSection,
  getCoffeeTalkArchivePreviews,
} from "@/lib/coffeeTalkStore";
import type { Task, TaskStore } from "@/lib/types";

export default function CoffeeTalkPage() {
  const [selectedDate, setSelectedDate] = useState(getTodayDateKey());
  const [day, setDay] = useState<CoffeeTalkDay | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [archivePreviews, setArchivePreviews] = useState<CoffeeTalkDayPreview[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Fetch tasks on mount
  useEffect(() => {
    async function loadTasks() {
      try {
        const res = await fetch("/api/tasks");
        if (res.ok) {
          const store = (await res.json()) as TaskStore;
          setTasks(store.tasks ?? []);
        }
      } catch {
        console.error("Failed to load tasks");
      }
    }
    loadTasks();
  }, []);

  // Load day when date changes or tasks load
  useEffect(() => {
    setIsLoading(true);
    const isToday = selectedDate === getTodayDateKey();

    if (isToday) {
      // Get or create today's day with task bootstrap
      const todayDay = getOrCreateToday(tasks);
      setDay(todayDay);
    } else {
      // Load existing day from archive
      const existingDay = getCoffeeTalkDay(selectedDate);
      setDay(existingDay);
    }

    setIsLoading(false);
  }, [selectedDate, tasks]);

  // Update archive previews
  useEffect(() => {
    setArchivePreviews(getCoffeeTalkArchivePreviews());
  }, [day]);

  // Extract unique projects from tasks
  const projects = useMemo(() => {
    const set = new Set<string>();
    tasks.forEach((t) => {
      if (t.project) set.add(t.project);
    });
    return Array.from(set);
  }, [tasks]);

  // Sync day to Supabase API
  const syncToSupabase = useCallback(async (dayToSync: CoffeeTalkDay) => {
    try {
      await fetch("/api/coffee-talk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ day: dayToSync }),
      });
    } catch (error) {
      console.error("Failed to sync Coffee Talk to Supabase:", error);
    }
  }, []);

  // Handlers
  const handleAddItem = useCallback(
    (section: CoffeeTalkSectionKey, item: CoffeeTalkItem) => {
      const updated = addItemToSection(selectedDate, section, item);
      if (updated) {
        setDay(updated);
        syncToSupabase(updated);
      }
    },
    [selectedDate, syncToSupabase]
  );

  const handleUpdateItem = useCallback(
    (section: CoffeeTalkSectionKey, id: string, updates: Partial<CoffeeTalkItem>) => {
      const updated = updateItemInSection(selectedDate, section, id, updates);
      if (updated) {
        setDay(updated);
        syncToSupabase(updated);
      }
    },
    [selectedDate, syncToSupabase]
  );

  const handleDeleteItem = useCallback(
    (section: CoffeeTalkSectionKey, id: string) => {
      const updated = removeItemFromSection(selectedDate, section, id);
      if (updated) {
        setDay(updated);
        syncToSupabase(updated);
      }
    },
    [selectedDate, syncToSupabase]
  );

  const handleTaskClick = useCallback((taskId: string) => {
    // For now, just log - could open a task modal or navigate
    console.log("Task clicked:", taskId);
  }, []);

  const handleDateChange = useCallback((date: string) => {
    setSelectedDate(date);
  }, []);

  const handleOpenArchive = useCallback(() => {
    setArchivePreviews(getCoffeeTalkArchivePreviews());
    setArchiveOpen(true);
  }, []);

  const handleCloseArchive = useCallback(() => {
    setArchiveOpen(false);
  }, []);

  // Loading state
  if (isLoading) {
    return (
      <div className="ctPage">
        <div className="ctLoading">Loading Coffee Talk…</div>
      </div>
    );
  }

  // No day found (viewing an old date that doesn't exist)
  if (!day) {
    return (
      <div className="ctPage">
        <CoffeeTalkDayHeader
          day={{
            date: selectedDate,
            topNews: [],
            topBusinessIdeas: [],
            topTodos: [],
            myProjects: [],
            myAchievements: [],
            improvements: [],
            lessonsLearned: [],
            createdAt: "",
            updatedAt: "",
          }}
          selectedDate={selectedDate}
          onDateChange={handleDateChange}
          onOpenArchive={handleOpenArchive}
        />
        <div className="ctEmptyDay">
          <p className="ctEmptyDayText">No Coffee Talk recorded for this date.</p>
          <button
            type="button"
            className="ctEmptyDayBtn"
            onClick={() => handleDateChange(getTodayDateKey())}
          >
            Go to Today
          </button>
        </div>
        <CoffeeTalkArchiveDrawer
          isOpen={archiveOpen}
          onClose={handleCloseArchive}
          previews={archivePreviews}
          selectedDate={selectedDate}
          onSelectDate={handleDateChange}
        />
      </div>
    );
  }

  return (
    <div className="ctPage">
      <CoffeeTalkDayHeader
        day={day}
        selectedDate={selectedDate}
        onDateChange={handleDateChange}
        onOpenArchive={handleOpenArchive}
      />

      <div className="ctHeroLayout">
        {/* Left column - 3 sections */}
        <div className="ctHeroColumn ctHeroColumn--left">
          {/* TOP To-Do's (index 2) */}
          <CoffeeTalkSection
            config={COFFEE_TALK_SECTIONS[2]}
            items={day[COFFEE_TALK_SECTIONS[2].key] as CoffeeTalkItem[]}
            tasks={tasks}
            projects={projects}
            todayDate={selectedDate}
            onAddItem={handleAddItem}
            onUpdateItem={handleUpdateItem}
            onDeleteItem={handleDeleteItem}
            onTaskClick={handleTaskClick}
          />
          {/* TOP News (index 0) */}
          <CoffeeTalkSection
            config={COFFEE_TALK_SECTIONS[0]}
            items={day[COFFEE_TALK_SECTIONS[0].key] as CoffeeTalkItem[]}
            tasks={tasks}
            projects={projects}
            todayDate={selectedDate}
            onAddItem={handleAddItem}
            onUpdateItem={handleUpdateItem}
            onDeleteItem={handleDeleteItem}
            onTaskClick={handleTaskClick}
          />
          {/* TOP Business Ideas (index 1) */}
          <CoffeeTalkSection
            config={COFFEE_TALK_SECTIONS[1]}
            items={day[COFFEE_TALK_SECTIONS[1].key] as CoffeeTalkItem[]}
            tasks={tasks}
            projects={projects}
            todayDate={selectedDate}
            onAddItem={handleAddItem}
            onUpdateItem={handleUpdateItem}
            onDeleteItem={handleDeleteItem}
            onTaskClick={handleTaskClick}
          />
        </div>

        {/* Right column - 4 sections */}
        <div className="ctHeroColumn ctHeroColumn--right">
          {/* My Projects (index 3) */}
          <CoffeeTalkSection
            config={COFFEE_TALK_SECTIONS[3]}
            items={day[COFFEE_TALK_SECTIONS[3].key] as CoffeeTalkItem[]}
            tasks={tasks}
            projects={projects}
            todayDate={selectedDate}
            onAddItem={handleAddItem}
            onUpdateItem={handleUpdateItem}
            onDeleteItem={handleDeleteItem}
            onTaskClick={handleTaskClick}
          />
          {/* My Achievements (index 4) */}
          <CoffeeTalkSection
            config={COFFEE_TALK_SECTIONS[4]}
            items={day[COFFEE_TALK_SECTIONS[4].key] as CoffeeTalkItem[]}
            tasks={tasks}
            projects={projects}
            todayDate={selectedDate}
            onAddItem={handleAddItem}
            onUpdateItem={handleUpdateItem}
            onDeleteItem={handleDeleteItem}
            onTaskClick={handleTaskClick}
          />
          {/* How to Improve (index 5) */}
          <CoffeeTalkSection
            config={COFFEE_TALK_SECTIONS[5]}
            items={day[COFFEE_TALK_SECTIONS[5].key] as CoffeeTalkItem[]}
            tasks={tasks}
            projects={projects}
            todayDate={selectedDate}
            onAddItem={handleAddItem}
            onUpdateItem={handleUpdateItem}
            onDeleteItem={handleDeleteItem}
            onTaskClick={handleTaskClick}
          />
        </div>
      </div>

      {/* Full-width Lessons Learned section */}
      <div className="ctFullWidthSection">
        <CoffeeTalkSection
          config={COFFEE_TALK_SECTIONS[6]}
          items={day[COFFEE_TALK_SECTIONS[6].key] as CoffeeTalkItem[]}
          tasks={tasks}
          projects={projects}
          todayDate={selectedDate}
          onAddItem={handleAddItem}
          onUpdateItem={handleUpdateItem}
          onDeleteItem={handleDeleteItem}
          onTaskClick={handleTaskClick}
        />
      </div>

      <CoffeeTalkArchiveDrawer
        isOpen={archiveOpen}
        onClose={handleCloseArchive}
        previews={archivePreviews}
        selectedDate={selectedDate}
        onSelectDate={handleDateChange}
      />
    </div>
  );
}
