import type { ReactNode } from "react";
import { PageShell } from "@/components/common/page-shell";
import { ProtectedRoute } from "@/components/common/ProtectedRoute";

export default function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <ProtectedRoute>
      <PageShell>{children}</PageShell>
    </ProtectedRoute>
  );
}
