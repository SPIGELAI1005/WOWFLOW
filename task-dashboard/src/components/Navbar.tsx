"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ThemeToggle } from "./ThemeToggle";
import { CommandPalette } from "@/components/CommandPalette";
import { BrandWordmark } from "@/components/BrandWordmark";
import { WOWFLOW_BRAND } from "@/lib/brand";

const PAGE_SUBTITLES: Record<string, string> = {
  "/": "Kanban List · Drag to reorder",
  "/matrix": "Eisenhower Matrix · Important vs Urgent",
  "/gantt": "Gantt Chart · Tasks with start and due dates",
  "/coffee-talk": WOWFLOW_BRAND.dailyReflectionLabel,
  "/governance": "Ideas, evaluation, approval gates, and delivery status",
};

const NAV_LINKS = [
  { href: "/coffee-talk", label: "Coffee Talk", short: "CT" },
  { href: "/governance", label: "Governance", short: "GW" },
  { href: "/", label: "Kanban List", short: "KL" },
  { href: "/matrix", label: "Eisenhower Matrix", short: "EM" },
  { href: "/gantt", label: "Gantt Chart", short: "GC" },
] as const;

export function Navbar() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const paletteKeyHandlerRef = useRef<((e: React.KeyboardEvent) => void) | null>(null);

  const subtitle = PAGE_SUBTITLES[path] ?? "Task Dashboard";
  const close = useCallback(() => setOpen(false), []);
  const closeMobileMenu = useCallback(() => setMobileMenuOpen(false), []);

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

  // Close mobile menu on route change
  useEffect(() => {
    const timer = window.setTimeout(() => setMobileMenuOpen(false), 0);
    return () => window.clearTimeout(timer);
  }, [path]);

  return (
    <header className={`navbar navbarMinimal ${mobileMenuOpen ? "navbarMobileOpen" : ""}`}>
      <div className="navbarInner navbarMinimalInner">
        <Link href="/" className="navbarBrand" aria-label="Home">
          <div className="navbarTitles">
            <span className="navbarAppName">
              <BrandWordmark compact />
            </span>
            <span className="navbarSubtitle">{subtitle}</span>
          </div>
        </Link>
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
        <nav className="navbarNav" aria-label="Main">
          {NAV_LINKS.map(({ href, label, short: shortLabel }) => (
            <Link
              key={href}
              href={href}
              className={`navbarLink ${path === href ? "navbarLinkActive" : ""}`}
              title={label}
              onClick={closeMobileMenu}
            >
              <span className="navbarLinkFull">{label}</span>
              <span className="navbarLinkShort" aria-hidden>{shortLabel}</span>
            </Link>
          ))}
          <span className="navbarSeparator" />
          <ThemeToggle />
        </nav>
        <button
          type="button"
          className="navbarHamburger"
          onClick={() => setMobileMenuOpen((v) => !v)}
          aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
          aria-expanded={mobileMenuOpen}
        >
          <span className="navbarHamburgerBar" />
          <span className="navbarHamburgerBar" />
          <span className="navbarHamburgerBar" />
        </button>
      </div>
      {mobileMenuOpen && (
        <div
          className="navbarMobileBackdrop"
          onClick={closeMobileMenu}
          aria-hidden
        />
      )}
    </header>
  );
}
