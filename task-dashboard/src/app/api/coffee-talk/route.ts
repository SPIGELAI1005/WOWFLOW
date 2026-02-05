import { NextRequest, NextResponse } from "next/server";
import {
  isSupabaseCoffeeTalkMode,
  fetchSupabaseCoffeeTalkDay,
  fetchAllSupabaseCoffeeTalkDays,
  saveSupabaseCoffeeTalkDay,
} from "@/lib/supabaseCoffeeTalk";
import {
  writeCoffeeTalkMarkdownFiles,
  readCoffeeTalkMarkdownFiles,
  coffeeTalkMarkdownFilesExist,
} from "@/lib/coffeeTalkMarkdownSync";
import type { CoffeeTalkDay } from "@/lib/coffeeTalkTypes";
import { getTodayDateKey } from "@/lib/coffeeTalkTypes";

// GET /api/coffee-talk?date=yyyy-mm-dd or GET /api/coffee-talk (all days)
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const dateKey = searchParams.get("date");

    // If Supabase mode, fetch from Supabase
    if (isSupabaseCoffeeTalkMode()) {
      if (dateKey) {
        const day = await fetchSupabaseCoffeeTalkDay(dateKey);
        return NextResponse.json({ day });
      } else {
        const days = await fetchAllSupabaseCoffeeTalkDays();
        return NextResponse.json({ days });
      }
    }

    // Local mode: read from markdown files
    if (dateKey) {
      if (coffeeTalkMarkdownFilesExist()) {
        const dayData = readCoffeeTalkMarkdownFiles(dateKey);
        const now = new Date().toISOString();
        const day: CoffeeTalkDay = {
          date: dateKey,
          topNews: [],
          topBusinessIdeas: [],
          topTodos: [],
          myProjects: [],
          myAchievements: [],
          improvements: [],
          lessonsLearned: [],
          createdAt: now,
          updatedAt: now,
          ...dayData,
        };
        return NextResponse.json({ day });
      }
      return NextResponse.json({ day: null });
    }

    return NextResponse.json({ days: [] });
  } catch (error) {
    console.error("Coffee Talk GET error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}

// POST /api/coffee-talk - Save a day
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const day = body.day as CoffeeTalkDay;

    if (!day || !day.date) {
      return NextResponse.json(
        { error: "Missing day data" },
        { status: 400 }
      );
    }

    // Always write to local markdown files
    try {
      writeCoffeeTalkMarkdownFiles(day);
    } catch (mdError) {
      console.warn("Could not write markdown files (may be read-only):", mdError);
    }

    // If Supabase mode, also save to Supabase
    if (isSupabaseCoffeeTalkMode()) {
      await saveSupabaseCoffeeTalkDay(day);
    }

    return NextResponse.json({ 
      success: true,
    });
  } catch (error) {
    console.error("Coffee Talk POST error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}
