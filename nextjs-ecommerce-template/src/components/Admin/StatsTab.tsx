"use client";

import { useEffect, useState, useCallback } from "react";
import { getAdminStats, AdminStats } from "@/services/admin.api";

const StatCard = ({
  label,
  value,
  sub,
  color,
}: {
  label: string;
  value: string | number;
  sub?: string;
  color?: string;
}) => (
  <div className="bg-white rounded-xl border border-gray-3 p-5 flex flex-col gap-1">
    <p className="text-xs font-medium text-dark-5 uppercase">{label}</p>
    <p className={`text-2xl font-bold ${color ?? "text-dark"}`}>{value}</p>
    {sub && <p className="text-xs text-dark-5">{sub}</p>}
  </div>
);

const StatsTab = () => {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  const load = useCallback(() => {
    setLoading(true);
    setErr("");
    getAdminStats()
      .then(setStats)
      .catch(() => setErr("Không thể tải dữ liệu"))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  if (loading) return <p className="text-dark-5 py-10 text-center">Đang tải...</p>;
  if (err) return (
    <div className="text-center py-10">
      <p className="text-red mb-3">{err}</p>
      <button onClick={load} className="px-4 py-2 bg-blue text-white rounded-lg text-sm">Thử lại</button>
    </div>
  );
  if (!stats) return null;

  const totalRevenue = stats.revenue_this_month + stats.repair_revenue_this_month;

  return (
    <div className="space-y-6">
      {/* Summary cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        <StatCard label="Người dùng" value={stats.total_users.toLocaleString("vi-VN")} sub={`${stats.total_customers} KH · ${stats.total_staff} NV`} />
        <StatCard label="Chi nhánh" value={stats.total_branches} />
        <StatCard label="Đơn tháng này" value={stats.orders_this_month.toLocaleString("vi-VN")} sub={`${stats.pending_orders} đang chờ`} color="text-blue" />
        <StatCard label="Doanh thu T.này" value={`${(totalRevenue / 1_000_000).toFixed(1)}M`} sub={`${(stats.revenue_this_month / 1_000_000).toFixed(1)}M bán + ${(stats.repair_revenue_this_month / 1_000_000).toFixed(1)}M SC`} color="text-green" />
        <StatCard label="Cần chú ý" value={stats.active_repairs + stats.low_stock} sub={`${stats.active_repairs} SC · ${stats.low_stock} sắp hết`} color="text-yellow" />
      </div>

      {/* Per-branch revenue */}
      {stats.branch_revenue.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-3 p-5">
          <h3 className="font-medium text-dark mb-4">Doanh thu theo chi nhánh (tháng này)</h3>
          <div className="space-y-3">
            {stats.branch_revenue.map((b, i) => {
              const pct = totalRevenue > 0 ? (b.revenue / (stats.revenue_this_month || 1)) * 100 : 0;
              return (
                <div key={i} className="flex items-center gap-3">
                  <p className="text-sm text-dark w-40 shrink-0 truncate">{b.branch}</p>
                  <div className="flex-1 bg-gray-2 rounded-full h-2">
                    <div
                      className="bg-blue h-2 rounded-full"
                      style={{ width: `${Math.min(pct, 100)}%` }}
                    />
                  </div>
                  <p className="text-sm font-medium text-dark w-28 text-right shrink-0">
                    {b.revenue.toLocaleString("vi-VN")}đ
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="flex justify-end">
        <button onClick={load} className="text-sm text-dark-5 hover:text-blue">↻ Làm mới</button>
      </div>
    </div>
  );
};

export default StatsTab;
