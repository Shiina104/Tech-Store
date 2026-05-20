"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getStoredUser } from "@/services/auth.api";
import StatsTab from "./StatsTab";
import AnalyticsTab from "./AnalyticsTab";
import UsersTab from "./UsersTab";
import BranchesTab from "./BranchesTab";
import CategoriesTab from "./CategoriesTab";
import ProductsTab from "./ProductsTab";
import OrdersTab from "./OrdersTab";
import QueuesTab from "./QueuesTab";
import RepairsTab from "./RepairsTab";
import LogsTab from "./LogsTab";

const TABS = [
  { key: "stats",      label: "📊 Tổng quan" },
  { key: "analytics",  label: "📈 Thống kê" },
  { key: "users",      label: "👤 Người dùng" },
  { key: "branches",   label: "🏪 Chi nhánh" },
  { key: "categories", label: "🗂 Danh mục" },
  { key: "products",   label: "📦 Sản phẩm" },
  { key: "orders",     label: "🛒 Đơn hàng" },
  { key: "queues",     label: "🔢 Hàng chờ" },
  { key: "repairs",    label: "🔧 Sửa chữa" },
  { key: "logs",      label: "📋 Nhật ký" },
];

const AdminDashboard = () => {
  const router = useRouter();
  const [tab, setTab] = useState("stats");

  useEffect(() => {
    const u = getStoredUser();
    if (!u || u.role !== "admin") {
      router.replace("/");
    }
  }, [router]);

  return (
    <section className="py-10 bg-gray-2 min-h-screen">
      <div className="max-w-[1400px] w-full mx-auto px-4 sm:px-8 xl:px-4">
        <h1 className="text-2xl font-bold text-dark mb-6">⚙️ Quản trị hệ thống</h1>

        {/* Tab bar — scrollable, proven pattern */}
        <div className="overflow-x-auto pb-1 mb-6">
          <div className="flex gap-1 bg-white border border-gray-3 rounded-xl p-1 min-w-max">
            {TABS.map((t) => (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                  tab === t.key
                    ? "bg-blue text-white"
                    : "text-dark hover:bg-gray-1"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {tab === "stats"      && <StatsTab />}
        {tab === "analytics"  && <AnalyticsTab />}
        {tab === "users"      && <UsersTab />}
        {tab === "branches"   && <BranchesTab />}
        {tab === "categories" && <CategoriesTab />}
        {tab === "products"   && <ProductsTab />}
        {tab === "orders"     && <OrdersTab />}
        {tab === "queues"     && <QueuesTab />}
        {tab === "repairs"    && <RepairsTab />}
        {tab === "logs"       && <LogsTab />}
      </div>
    </section>
  );
};

export default AdminDashboard;
