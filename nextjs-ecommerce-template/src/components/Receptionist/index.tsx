"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { getStoredUser } from "@/services/auth.api";
import QueueTab from "./QueueTab";
import QueueHistoryTab from "./QueueHistoryTab";
import RepairListTab from "./RepairListTab";

const TABS = [
  { key: "queue", label: "🎫 Hàng chờ" },
  { key: "history", label: "📋 Lịch sử" },
  { key: "repairs", label: "🔧 Phiếu sửa chữa" },
];

const ReceptionistDashboard = () => {
  const router = useRouter();
  const [tab, setTab] = useState("queue");
  const queueRef = useRef<{ refresh: () => void }>(null);
  const historyRef = useRef<{ refresh: () => void }>(null);
  const repairRef = useRef<{ refresh: () => void }>(null);

  const handleRefresh = () => {
    if (tab === "queue") queueRef.current?.refresh();
    else if (tab === "history") historyRef.current?.refresh();
    else repairRef.current?.refresh();
  };

  useEffect(() => {
    const u = getStoredUser();
    if (!u || !["receptionist", "branch_manager", "admin"].includes(u.role)) {
      router.replace("/");
    }
  }, [router]);

  return (
    <section className="py-12 bg-gray-2 min-h-screen">
      <div className="max-w-[1170px] mx-auto px-4 sm:px-8 xl:px-0">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-dark">Trang Lễ Tân</h1>
          <Link
            href="/receptionist/customers"
            className="flex items-center gap-2 border border-gray-3 bg-white text-dark text-sm px-4 py-2 rounded-lg hover:bg-gray-1 hover:border-blue transition-colors"
          >
            🔍 Tìm khách hàng
          </Link>
        </div>

        {/* Tabs + actions */}
        <div className="flex items-center gap-3 mb-6">
          <div className="flex gap-1 bg-white border border-gray-3 rounded-xl p-1">
            {TABS.map((t) => (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={`px-5 py-2 rounded-lg text-sm font-medium transition-colors ${
                  tab === t.key ? "bg-blue text-white shadow" : "text-dark hover:bg-gray-1"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <div className="ml-auto flex items-center gap-2">
            <button
              onClick={handleRefresh}
              className="px-4 py-2 text-sm text-dark-5 bg-white border border-gray-3 rounded-lg hover:border-blue hover:text-blue transition-colors"
            >
              ↻ Làm mới
            </button>
            <button
              onClick={() => router.push("/receptionist/repair/create")}
              className="px-4 py-2 text-sm bg-blue text-white rounded-lg hover:bg-blue-dark transition-colors font-medium"
            >
              + Tạo phiếu sửa
            </button>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-3 p-6">
          {tab === "queue" && <QueueTab ref={queueRef} />}
          {tab === "history" && <QueueHistoryTab ref={historyRef} />}
          {tab === "repairs" && <RepairListTab ref={repairRef} />}
        </div>
      </div>
    </section>
  );
};

export default ReceptionistDashboard;