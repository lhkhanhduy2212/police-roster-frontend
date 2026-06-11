/**
 * Sidebar Header Component
 * 
 * Server Component - No client logic, never re-renders
 * Static content that doesn't depend on route changes
 */
export function SidebarHeader() {
  return (
    <div className="border-b border-slate-200 px-6 py-5">
      <p className="text-xs uppercase tracking-[0.4em] text-slate-400">
        Điều hành
      </p>
      <h2 className="text-xl font-semibold text-slate-900">
        Trung tâm nhiệm vụ
      </h2>
    </div>
  );
}

