"use client";

import { ReactNode, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ThemeToggle } from "./ThemeToggle";
import { CommandPalette } from "@/components/CommandPalette";

const NAV_LINKS = [
  { href: "/", label: "Kanban List" },
  { href: "/matrix", label: "Eisenhower Matrix" },
  { href: "/gantt", label: "Gantt Chart" },
] as const;

export function Navbar({
  subtitle,
  right,
}: {
  subtitle?: ReactNode;
  right?: ReactNode;
}) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const paletteKeyHandlerRef = useRef<((e: React.KeyboardEvent) => void) | null>(null);

  const close = useCallback(() => setOpen(false), []);

  const registerKeyHandler = useCallback((handler: ((e: React.KeyboardEvent) => void) | null) => {
    paletteKeyHandlerRef.current = handler;
  }, []);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setOpen(true);
        inputRef.current?.focus();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (!open) return;
    function onMouseDown(e: MouseEvent) {
      const el = wrapRef.current;
      if (el && !el.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onMouseDown);
    return () => document.removeEventListener("mousedown", onMouseDown);
  }, [open]);

  return (
    <header className="navbar">
      <div className="navbarInner">
        <div className="navbarBrand">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="navbarLogo" src="/logo.jpg" alt="" />
          <div className="navbarTitles">
            <span className="navbarAppName">CO:FE(X) // Task Dashboard</span>
            {subtitle != null && (
              <span className="navbarSubtitle">{subtitle}</span>
            )}
          </div>
        </div>

        <nav className="navbarNav" aria-label="Main">
          <div ref={wrapRef} className="navbarSearchWrap">
            <input
              ref={inputRef}
              type="text"
              className="navbarSearchInput"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onFocus={() => setOpen(true)}
              onKeyDown={(e) => {
                if (open && paletteKeyHandlerRef.current) paletteKeyHandlerRef.current(e);
              }}
              placeholder="Search or run a command…"
              aria-label="Search or run a command"
              aria-expanded={open}
              aria-controls="command-palette-list"
            />
            <CommandPalette
              open={open}
              onClose={close}
              query={query}
              setQuery={setQuery}
              inputRef={inputRef}
              registerKeyHandler={registerKeyHandler}
            />
          </div>
          <Link
            href="/"
            className={`navbarLink ${path === "/" ? "navbarLinkActive" : ""}`}
          >
            Kanban List
          </Link>
          <Link
            href="/matrix"
            className={`navbarLink ${path === "/matrix" ? "navbarLinkActive" : ""}`}
          >
            Eisenhower Matrix
          </Link>
          <Link
            href="/gantt"
            className={`navbarLink ${path === "/gantt" ? "navbarLinkActive" : ""}`}
          >
            Gantt Chart
          </Link>
          <span className="navbarSeparator" aria-hidden />
          <ThemeToggle />
          <span className="navbarSeparator" aria-hidden />
          <div className="navbarExtra">{right ?? null}</div>
        </nav>
      </div>
    </header>
  );
}
