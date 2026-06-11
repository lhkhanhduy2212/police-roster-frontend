/**
 * Example Layout Implementation
 * 
 * This file shows how to integrate the optimized Sidebar into your layout.
 * Copy this structure to your actual layout.tsx file.
 */

import type { ReactNode } from "react";
import { Sidebar } from "./sidebar";

export default function DashboardLayoutExample({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className="flex h-screen flex-col bg-slate-50 overflow-hidden">
      {/* Optional: Header */}
      <header className="shrink-0 border-b bg-white">
        {/* Your header content */}
      </header>

      {/* Main Layout: Sidebar + Content */}
      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar - Never remounts, persists across route changes */}
        <Sidebar />

        {/* Main Content - Scrollable */}
        <main className="flex-1 overflow-y-auto bg-slate-50 p-4 md:p-6">
          {children}
        </main>
      </div>

      {/* Optional: Footer */}
      <footer className="shrink-0 border-t bg-white">
        {/* Your footer content */}
      </footer>
    </div>
  );
}

