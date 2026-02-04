"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const STORAGE_KEY = "cofe-nav-sidebar-open";

const NAV_LINKS = [
  { href: "/", label: "Kanban List", letter: "K" },
  { href: "/matrix", label: "Eisenhower Matrix", letter: "M" },
  { href: "/gantt", label: "Gantt Chart", letter: "G" },
] as const;

export function CollapsibleNavSidebar() {
  const path = usePathname();
  const [open, setOpen] = useState(true);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved !== null) setOpen(saved === "true");
  }, []);

  const toggle = useCallback(() => {
    setOpen((v) => {
      const next = !v;
      localStorage.setItem(STORAGE_KEY, String(next));
      return next;
    });
  }, []);

  const closeMobileDrawer = useCallback(() => setMobileDrawerOpen(false), []);

  return (
    <>
      {/* Mobile menu button: visible only on small screens */}
      <button
        type="button"
        className="sidebarMobileTrigger"
        onClick={() => setMobileDrawerOpen(true)}
        aria-label="Open menu"
        aria-expanded={mobileDrawerOpen}
      >
        <span className="sidebarMobileTriggerBar" aria-hidden />
        <span className="sidebarMobileTriggerBar" aria-hidden />
        <span className="sidebarMobileTriggerBar" aria-hidden />
      </button>

      {/* Mobile drawer backdrop */}
      {mobileDrawerOpen && (
        <div
          className="sidebarBackdrop"
          onClick={closeMobileDrawer}
          onKeyDown={(e) => e.key === "Escape" && closeMobileDrawer()}
          aria-hidden
        />
      )}

      {/* Sidebar – structure aligned with filter panel: toggle strip + content with "Menu" title */}
      <aside
        className={`sidebar ${open ? "sidebarOpen" : "sidebarClosed"} ${mobileDrawerOpen ? "sidebarDrawerOpen" : ""}`}
        aria-label="Menu"
      >
        <button
          type="button"
          className="sidebarToggle"
          onClick={toggle}
          aria-expanded={open}
          aria-label={open ? "Collapse menu" : "Expand menu"}
          title={open ? "Collapse menu" : "Expand menu"}
        >
          <span className="sidebarToggleIcon" aria-hidden>
            {open ? "‹" : "›"}
          </span>
          <span className="sidebarToggleLabel">Menu</span>
        </button>
        <div className="sidebarContent">
          <div className="sidebarInner">
            <p className="sidebarTitle">Menu</p>
            <nav className="sidebarNav">
              {NAV_LINKS.map(({ href, label, letter }) => (
                <Link
                  key={href}
                  href={href}
                  className={`sidebarLink ${path === href ? "sidebarLinkActive" : ""}`}
                  onClick={closeMobileDrawer}
                  title={!open ? label : undefined}
                  aria-label={label}
                >
                  {open ? label : <span className="sidebarLinkLetter">{letter}</span>}
                </Link>
              ))}
            </nav>
            {open && (
              <p className="sidebarFooter">
                Source of truth is <code>tasks.json</code>, and we keep <code>TASKS.md</code> in sync.
              </p>
            )}
          </div>
        </div>
      </aside>
    </>
  );
}
