"use client";

import { useState } from "react";
import { PostManagementPage } from "../posts/post-management-page";
import { WardManagementPage } from "./ward-management-page";
import { canManageMasterData } from "@/lib/permissions";
import { useAuthStore } from "@/store/authStore";

type TabType = "checkpoint" | "ward";

export function CheckpointWardManagementPage() {
  const [activeTab, setActiveTab] = useState<TabType>("checkpoint");
  const currentRole = useAuthStore((state) => state.user?.role);
  const canManage = canManageMasterData(currentRole);

  return (
    <section className="space-y-6">
      {/* Header with Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold uppercase text-slate-900">
          QUẢN LÝ CHỐT VÀ PHƯỜNG
        </h1>
      </div>

      {/* Tab Navigation */}
      <div className="flex gap-2 border-b border-slate-200">
        <button
          type="button"
          onClick={() => setActiveTab("checkpoint")}
          className={`px-6 py-3 text-sm font-semibold uppercase tracking-wide transition-colors ${
            activeTab === "checkpoint"
              ? "border-b-2 border-blue-900 text-blue-900"
              : "text-slate-500 hover:text-slate-900"
          }`}
        >
          Quản lý Chốt
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("ward")}
          className={`px-6 py-3 text-sm font-semibold uppercase tracking-wide transition-colors ${
            activeTab === "ward"
              ? "border-b-2 border-blue-900 text-blue-900"
              : "text-slate-500 hover:text-slate-900"
          }`}
        >
          Quản lý Phường
        </button>
      </div>

      {/* Tab Content */}
      <div className="mt-6">
        {activeTab === "checkpoint" ? (
          <PostManagementPage canManage={canManage} />
        ) : (
          <WardManagementPage canManage={canManage} />
        )}
      </div>
    </section>
  );
}
