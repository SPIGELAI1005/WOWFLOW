"use client";

import { ReactNode } from "react";
import { Navbar } from "./Navbar";

interface AppShellProps {
  children: ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  return (
    <>
      <Navbar />
      <div className="app-body">
        <main className="app-main">
          <div className="container">{children}</div>
        </main>
      </div>
    </>
  );
}
