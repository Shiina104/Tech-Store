"use client";

import { useState } from "react";
import OrderLogsTab from "./OrderLogsTab";
import QueueLogsTab from "./QueueLogsTab";
import RepairLogsTab from "./RepairLogsTab";

type LogSubTab = "orders" | "queues" | "repairs";

const SUB_TABS: { key: LogSubTab; label: string }[] = [
  { key: "orders",  label: "📋 Đơn hàng" },
  { key: "queues",  label: "🔢 Hàng chờ" },
  { key: "repairs", label: "🔧 Sửa chữa" },
];

const LogsTab = ({ branchManagerMode = false }: { branchManagerMode?: boolean }) => {
  const [sub, setSub] = useState<LogSubTab>("orders");

  return (
    <div className="space-y-5">
      <div className="flex gap-2 border-b border-gray-3">
        {SUB_TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setSub(t.key)}
            className={`px-4 py-2 text-sm font-medium rounded-t-lg transition-colors ${
              sub === t.key
                ? "bg-blue text-white"
                : "text-dark-5 hover:text-dark hover:bg-gray-2"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {sub === "orders"  && <OrderLogsTab  branchManagerMode={branchManagerMode} />}
      {sub === "queues"  && <QueueLogsTab  branchManagerMode={branchManagerMode} />}
      {sub === "repairs" && <RepairLogsTab branchManagerMode={branchManagerMode} />}
    </div>
  );
};

export default LogsTab;
