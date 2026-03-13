"use client";

import { useState, useEffect } from "react";
import { formatCoffeeTalkDate, getTodayDateKey } from "@/lib/coffeeTalkTypes";
import type { CoffeeTalkDay } from "@/lib/coffeeTalkTypes";
import { generateDailySummary } from "@/lib/coffeeTalkAI";
import { WOWFLOW_BRAND } from "@/lib/brand";

const TITLE_VARIANTS = [
  "WOWFLOW",
  "WOWFLOW COFFEE TALK",
  "WOWFLOW DAILY BRIEFING",
  "WOWFLOW IDEAS HUB",
  "WOWFLOW OPERATIONS REVIEW",
  "WOWFLOW SMART PLANNING",
];

interface CoffeeTalkDayHeaderProps {
  day: CoffeeTalkDay;
  selectedDate: string;
  onDateChange: (date: string) => void;
  onOpenArchive: () => void;
}

export function CoffeeTalkDayHeader({
  day,
  selectedDate,
  onDateChange,
  onOpenArchive,
}: CoffeeTalkDayHeaderProps) {
  const [summary, setSummary] = useState<string>("");
  const [displayText, setDisplayText] = useState("");
  const [titleIndex, setTitleIndex] = useState(0);
  const [isTyping, setIsTyping] = useState(true);
  const isToday = selectedDate === getTodayDateKey();

  useEffect(() => {
    const currentTitle = TITLE_VARIANTS[titleIndex];
    if (isTyping && displayText.length < currentTitle.length) {
      const timeout = setTimeout(() => {
        setDisplayText(currentTitle.slice(0, displayText.length + 1));
      }, 80 + Math.random() * 40);
      return () => clearTimeout(timeout);
    }
    if (isTyping) {
      const timeout = setTimeout(() => {
        setIsTyping(false);
      }, 2500);
      return () => clearTimeout(timeout);
    }
    if (displayText.length > 0) {
      const timeout = setTimeout(() => {
        setDisplayText(displayText.slice(0, -1));
      }, 40);
      return () => clearTimeout(timeout);
    }
    const timeout = setTimeout(() => {
      setTitleIndex((prev) => (prev + 1) % TITLE_VARIANTS.length);
      setIsTyping(true);
    }, 0);
    return () => clearTimeout(timeout);
  }, [displayText, isTyping, titleIndex]);

  useEffect(() => {
    let cancelled = false;
    generateDailySummary(day).then((s) => {
      if (!cancelled) setSummary(s);
    });
    return () => {
      cancelled = true;
    };
  }, [day]);

  function handlePrevDay() {
    const current = new Date(selectedDate + "T12:00:00");
    current.setDate(current.getDate() - 1);
    onDateChange(current.toISOString().split("T")[0]);
  }

  function handleNextDay() {
    const current = new Date(selectedDate + "T12:00:00");
    current.setDate(current.getDate() + 1);
    const next = current.toISOString().split("T")[0];
    // Don't go past today
    if (next <= getTodayDateKey()) {
      onDateChange(next);
    }
  }

  function handleToday() {
    onDateChange(getTodayDateKey());
  }

  function handleDatePick(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = e.target.value;
    if (picked && picked <= getTodayDateKey()) {
      onDateChange(picked);
    }
  }

  return (
    <header className="ctDayHeader">
      <div className="ctDayHeaderBgGradient" />
      <div className="ctDayHeaderContent">
        <div className="ctDayHeaderTop">
          <div className="ctDayHeaderTitles">
            <h1 className="ctDayHeaderTitle">
              {(() => {
                const words = displayText.split(" ");
                if (words.length <= 1) {
                  return <span className="ctTitleWord1">{displayText}</span>;
                }
                if (words.length === 2) {
                  return (
                    <>
                      <span className="ctTitleWord1">{words[0]} </span>
                      <span className="ctTitleWord2">{words[1]}</span>
                    </>
                  );
                }
                // 3+ words: first white, second red, rest silver
                return (
                  <>
                    <span className="ctTitleWord1">{words[0]} </span>
                    <span className="ctTitleWord2">{words[1]} </span>
                    <span className="ctTitleWord3">{words.slice(2).join(" ")}</span>
                  </>
                );
              })()}
              <span className="ctTypewriterCursor">|</span>
            </h1>
            <p className="ctDayHeaderSubtitle">{WOWFLOW_BRAND.dailyReflectionLabel}</p>
          </div>
          <div className="ctDayHeaderActions">
            <button
              type="button"
              className="ctArchiveBtn"
              onClick={onOpenArchive}
            >
              <span className="ctArchiveIcon">⌸</span> Archive
            </button>
          </div>
        </div>

        <div className="ctDayNav">
          <button
            type="button"
            className="ctDayNavBtn"
            onClick={handlePrevDay}
            aria-label="Previous day"
          >
            ←
          </button>

          <div className="ctDayNavCenter">
            <span className="ctDayNavDate">{formatCoffeeTalkDate(selectedDate)}</span>
            <input
              type="date"
              className="ctDayNavPicker"
              value={selectedDate}
              max={getTodayDateKey()}
              onChange={handleDatePick}
              aria-label="Pick a date"
            />
            {!isToday && (
              <button
                type="button"
                className="ctDayNavToday"
                onClick={handleToday}
              >
                Today
              </button>
            )}
          </div>

          <button
            type="button"
            className="ctDayNavBtn"
            onClick={handleNextDay}
            disabled={isToday}
            aria-label="Next day"
          >
            →
          </button>
        </div>

        {summary && (
          <div className="ctDaySummary">
            <span className="ctDaySummaryText">{summary}</span>
          </div>
        )}
      </div>
    </header>
  );
}
