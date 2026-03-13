"use client";

import { useEffect, useState } from "react";
import { getStorageItem, setStorageItem } from "@/lib/storage";

type Theme = "light" | "dark" | "system";

const STORAGE_KEY = "wowflow-theme";
const LEGACY_STORAGE_KEYS = ["cofe-theme"];

function applyTheme(theme: Theme) {
  const root = document.documentElement;
  if (theme === "system") {
    root.removeAttribute("data-theme");
    return;
  }
  root.setAttribute("data-theme", theme);
}

export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>(() => {
    return (getStorageItem([STORAGE_KEY, ...LEGACY_STORAGE_KEYS]) as Theme | null) ?? "system";
  });

  useEffect(() => {
    setStorageItem(STORAGE_KEY, theme, LEGACY_STORAGE_KEYS);
    applyTheme(theme);
  }, [theme]);

  function cycle() {
    const next: Theme = theme === "system" ? "light" : theme === "light" ? "dark" : "system";
    setTheme(next);
    setStorageItem(STORAGE_KEY, next, LEGACY_STORAGE_KEYS);
    applyTheme(next);
  }

  const label = theme === "system" ? "Auto" : theme === "light" ? "Light" : "Dark";

  return (
    <button
      className="navbarThemeBtn"
      type="button"
      onClick={cycle}
      title="Toggle theme (Auto, Light, Dark)"
      aria-label={`Theme: ${label}. Click to cycle.`}
    >
      <span className="navbarThemeIcon" aria-hidden>◐</span>
      {label}
    </button>
  );
}
