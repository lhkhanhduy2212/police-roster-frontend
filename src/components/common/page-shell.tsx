import type { ReactNode } from "react";
import { LazyMinimalistSidebar } from "./lazy-minimalist-sidebar";
import { AppHeader } from "./app-header";
import { AppFooter } from "./footer";

type PageShellProps = {
  children: ReactNode;
};

export function PageShell({ children }: PageShellProps) {
  return (
    <div className="flex h-screen flex-col bg-slate-50 font-sans overflow-hidden">
      {/* 1. HEADER (Fixed Top) */}
      <div className="z-50 shrink-0 shadow-md">
        <AppHeader />
      </div>

      {/* 2. BODY (Sidebar + Scrollable Content) */}
      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar (Fixed Left) */}
        <aside className="hidden w-64 shrink-0 border-r bg-white md:block">
          <div className="flex h-full flex-col">
            <div className="border-b px-6 py-5">
              <p className="text-xs uppercase tracking-[0.4em] text-slate-400">
                Điều hành
              </p>
              <h2 className="text-xl font-semibold text-slate-900">
                Trung tâm nhiệm vụ
              </h2>
            </div>
            <div className="flex-1 overflow-y-auto px-4 py-4">
              <LazyMinimalistSidebar />
            </div>
          </div>
        </aside>

        {/* Main Content (Scrollable Area) */}
        <main className="flex-1 overflow-y-auto bg-slate-50 p-4 md:p-6 scroll-smooth">
          <div className="space-y-6">{children}</div>
        </main>
      </div>

      {/* 3. FOOTER (Fixed Bottom) */}
      <div className="z-50 shrink-0 border-t bg-white">
        <AppFooter />
      </div>
    </div>
  );
}

