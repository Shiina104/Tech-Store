"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getStoredUser } from "@/services/auth.api";
import StatsTab from "./StatsTab";
import StaffTab from "./StaffTab";
import InventoryTab from "./InventoryTab";
import AnalyticsTab from "./AnalyticsTab";
import LogsTab from "../Admin/LogsTab";

const TABS = [
  { key: "stats", label: "📊 Tổng quan" },
  { key: "staff", label: "👥 Nhân viên" },
  { key: "inventory", label: "📦 Kho hàng" },
  { key: "analytics", label: "📈 Thống kê" },
  { key: "logs",      label: "📋 Nhật ký" },
];

const BranchManagerDashboard = () => {
  const router = useRouter();
  const [tab, setTab] = useState("stats");

  useEffect(() => {
    const u = getStoredUser();
    if (!u || !["branch_manager", "admin"].includes(u.role)) {
      router.replace("/");
    }
  }, [router]);

  return (
    <section className="py-10 px-4 max-w-5xl mx-auto">
      <h1 className="text-2xl font-bold text-dark mb-6">Quản lý chi nhánh</h1>

      {/* Tab bar */}
      <div className="flex gap-1 mb-6 border-b border-gray-3">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-5 py-2.5 text-sm font-medium transition-colors rounded-t-lg ${
              tab === t.key
                ? "bg-white border border-b-white border-gray-3 text-blue -mb-px"
                : "text-gray-500 hover:text-dark"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "stats" && <StatsTab />}
      {tab === "staff" && <StaffTab />}
      {tab === "inventory" && <InventoryTab />}
      {tab === "analytics" && <AnalyticsTab />}
      {tab === "logs"      && <LogsTab branchManagerMode />}
    </section>
  );
};

export default BranchManagerDashboard;