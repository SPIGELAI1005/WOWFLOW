"use client";

import { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { ThemeToggle } from "./ThemeToggle";

export function Navbar({
  title,
  subtitle,
  right,
}: {
  title: string;
  subtitle?: ReactNode;
  right?: ReactNode;
}) {
  const path = usePathname();
  const is = (p: string) => path === p;

  return (
    <header className="navbar">
      <div className="navbarRow">
        <div className="brand">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="logo" src="/logo.jpg" alt="COFE" />
          <div>
            <div className="title">{title}</div>
            <div className="subtitle">{subtitle}</div>
          </div>
        </div>

        <nav className="tabs">
          <a className={`tab ${is("/") ? "tabActive" : ""}`} href="/">
            Board
          </a>
          <a className={`tab ${is("/matrix") ? "tabActive" : ""}`} href="/matrix">
            Matrix
          </a>
          <a className={`tab ${is("/gantt") ? "tabActive" : ""}`} href="/gantt">
            Gantt
          </a>
          <ThemeToggle />
          {right}
        </nav>
      </div>
    </header>
  );
}
