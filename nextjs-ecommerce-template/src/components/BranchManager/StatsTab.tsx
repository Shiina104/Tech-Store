"use client";

import { useEffect, useState } from "react";
import { BranchStats, fetchBranchStats } from "@/services/staff.api";
import { fmtMoney, EMPLOYMENT_STATUS_MAP, REPAIR_STATUS_MAP } from "./helpers";

const StatsTab = () => {
  const [stats, setStats] = useState<BranchStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchBranchStats()
      .then(setStats)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p className="text-gray-400 text-sm">Đang tải thống kê...</p>;
  if (!stats) return <p className="text-red-400 text-sm">Không thể tải thống kê.</p>;

  const statCards = [
    {
      label: "Nhân viên đang làm",
      value: stats.staff_by_status.working ?? 0,
      sub: `Tổng: ${stats.staff_total} nhân viên`,
      color: "text-blue-600 bg-blue-50",
    },
    {
      label: "Phiếu sửa đang xử lý",
      value:
        (stats.repair_by_status.reception ?? 0) +
        (stats.repair_by_status.repairing ?? 0),
      sub: `Hoàn thành: ${stats.repair_by_status.completed ?? 0}`,
      color: "text-orange-600 bg-orange-50",
    },
    {
      label: "Doanh thu tháng này",
      value: fmtMoney(stats.revenue_this_month),
      sub: "Từ phiếu sửa chữa hoàn thành",
      color: "text-green-600 bg-green-50",
    },
    {
      label: "Sản phẩm tồn kho thấp",
      value: stats.low_stock_count,
      sub: `Tổng mặt hàng trong kho: ${stats.stock_total_products}`,
      color:
        stats.low_stock_count > 0
          ? "text-red-600 bg-red-50"
          : "text-gray-600 bg-gray-100",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4">
        {statCards.map((c) => (
          <div key={c.label} className={`rounded-xl p-5 ${c.color}`}>
            <p className="text-sm font-medium opacity-80">{c.label}</p>
            <p className="text-3xl font-bold mt-1">{c.value}</p>
            <p className="text-xs mt-1 opacity-70">{c.sub}</p>
          </div>
        ))}
      </div>

      <div>
        <h3 className="font-semibold text-dark mb-3">Phiếu sửa theo trạng thái</h3>
        <div className="grid grid-cols-4 gap-3">
          {Object.entries(stats.repair_by_status).map(([key, count]) => (
            <div key={key} className="border border-gray-3 rounded-lg p-3 text-center">
              <p className="text-xs text-gray-500 mb-1">
                {REPAIR_STATUS_MAP[key] ?? key}
              </p>
              <p className="text-2xl font-bold text-dark">{count}</p>
            </div>
          ))}
        </div>
      </div>

      <div>
        <h3 className="font-semibold text-dark mb-3">Nhân viên theo trạng thái</h3>
        <div className="grid grid-cols-4 gap-3">
          {Object.entries(stats.staff_by_status).map(([key, count]) => (
            <div key={key} className="border border-gray-3 rounded-lg p-3 text-center">
              <p className="text-xs text-gray-500 mb-1">
                {EMPLOYMENT_STATUS_MAP[key] ?? key}
              </p>
              <p className="text-2xl font-bold text-dark">{count}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default StatsTab;
