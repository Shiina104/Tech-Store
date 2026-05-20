"use client";

import { useEffect, useState, useCallback } from "react";
import { BranchAnalytics, MonthlyRevenue, WeeklyRevenue } from "@/services/staff.api";
import { getBranchAnalytics, AdminBranch, adminListBranches } from "@/services/admin.api";

const MONTH_LABELS = ["T1","T2","T3","T4","T5","T6","T7","T8","T9","T10","T11","T12"];

const BarChart = ({
  bars,
  labels,
  title,
}: {
  bars: { sales: number; repair: number }[];
  labels: string[];
  title: string;
}) => {
  const maxVal = Math.max(...bars.map((b) => b.sales + b.repair), 1);
  return (
    <div className="bg-white rounded-xl border border-gray-3 p-5">
      <p className="text-sm font-medium text-dark mb-4">{title}</p>
      <div className="flex gap-1 h-48 border-b border-gray-3">
        {bars.map((b, i) => {
          const total = b.sales + b.repair;
          const pctSales = (b.sales / maxVal) * 100;
          const pctRepair = (b.repair / maxVal) * 100;
          return (
            <div
              key={i}
              className="flex-1 flex flex-col justify-end items-center gap-px group relative"
            >
              {/* Tooltip */}
              <div className="absolute bottom-full mb-2 hidden group-hover:flex flex-col items-center z-10 pointer-events-none">
                <div className="bg-dark text-white text-2xs rounded px-2 py-1 whitespace-nowrap">
                  <div>Bán: {b.sales.toLocaleString("vi-VN")}đ</div>
                  <div>SC: {b.repair.toLocaleString("vi-VN")}đ</div>
                  <div className="font-medium">T: {total.toLocaleString("vi-VN")}đ</div>
                </div>
                <div className="border-4 border-transparent border-t-dark" />
              </div>
              <div className="w-full flex flex-col justify-end" style={{ height: `${(total / maxVal) * 100}%`, minHeight: total > 0 ? "2px" : "0" }}>
                <div className="w-full bg-blue/70 rounded-t-sm" style={{ height: `${pctSales > 0 ? (pctSales / (pctSales + pctRepair)) * 100 : 0}%` }} />
                <div className="w-full bg-green/70" style={{ height: `${pctRepair > 0 ? (pctRepair / (pctSales + pctRepair)) * 100 : 0}%` }} />
              </div>
            </div>
          );
        })}
      </div>
      <div className="flex gap-1 mt-1">
        {labels.map((l, i) => (
          <div key={i} className="flex-1 text-center text-2xs text-dark-5">{l}</div>
        ))}
      </div>
      <div className="flex items-center gap-4 mt-3">
        <span className="flex items-center gap-1 text-2xs text-dark-5"><span className="w-3 h-3 rounded-sm bg-blue/70 inline-block" /> Bán hàng</span>
        <span className="flex items-center gap-1 text-2xs text-dark-5"><span className="w-3 h-3 rounded-sm bg-green/70 inline-block" /> Sửa chữa</span>
      </div>
    </div>
  );
};

const AnalyticsTab = () => {
  const currentYear = new Date().getFullYear();
  const [year, setYear] = useState(String(currentYear));
  const [month, setMonth] = useState("");
  const [branchId, setBranchId] = useState("");
  const [branches, setBranches] = useState<AdminBranch[]>([]);
  const [data, setData] = useState<BranchAnalytics | null>(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    adminListBranches({ page_size: "100" })
      .then((r) => setBranches(r.results))
      .catch(() => {});
  }, []);

  const load = useCallback(() => {
    setLoading(true);
    setErr("");
    const params: Record<string, string> = { year };
    if (month) params.month = month;
    if (branchId) params.branch_id = branchId;
    getBranchAnalytics(params)
      .then((d) => setData(d as BranchAnalytics))
      .catch(() => setErr("Không thể tải dữ liệu"))
      .finally(() => setLoading(false));
  }, [year, month, branchId]);

  useEffect(() => { load(); }, [load]);

  const isMonthView = month !== "";

  const monthBars: { sales: number; repair: number }[] = data
    ? data.revenue_by_month.map((r: MonthlyRevenue) => ({ sales: r.sales_revenue, repair: r.repair_revenue }))
    : [];
  const weekBars: { sales: number; repair: number }[] = (data?.revenue_by_week ?? []).map(
    (r: WeeklyRevenue) => ({ sales: r.sales_revenue, repair: r.repair_revenue })
  );

  const totalSales = data?.revenue_by_month.reduce((s, r) => s + r.sales_revenue, 0) ?? 0;
  const totalRepair = data?.revenue_by_month.reduce((s, r) => s + r.repair_revenue, 0) ?? 0;

  return (
    <div className="space-y-5">
      {/* Filters */}
      <div className="flex flex-wrap gap-3 items-end">
        <div>
          <label className="block text-xs text-dark-5 mb-1">Năm</label>
          <select
            value={year}
            onChange={(e) => setYear(e.target.value)}
            className="border border-gray-3 rounded-lg px-3 py-2 text-sm bg-white"
          >
            {[currentYear, currentYear - 1, currentYear - 2].map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs text-dark-5 mb-1">Tháng (tuỳ chọn)</label>
          <select
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="border border-gray-3 rounded-lg px-3 py-2 text-sm bg-white"
          >
            <option value="">Cả năm</option>
            {Array.from({ length: 12 }, (_, i) => (
              <option key={i + 1} value={i + 1}>Tháng {i + 1}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs text-dark-5 mb-1">Chi nhánh (tuỳ chọn)</label>
          <select
            value={branchId}
            onChange={(e) => setBranchId(e.target.value)}
            className="border border-gray-3 rounded-lg px-3 py-2 text-sm bg-white"
          >
            <option value="">Toàn hệ thống</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>{b.name}</option>
            ))}
          </select>
        </div>
        <button onClick={load} className="px-4 py-2 bg-blue text-white rounded-lg text-sm hover:bg-blue-dark">
          Xem
        </button>
      </div>

      {loading && <p className="text-dark-5 py-8 text-center">Đang tải...</p>}
      {err && <p className="text-red py-4 text-center">{err}</p>}

      {!loading && data && (
        <>
          {/* Summary row */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            <div className="bg-white rounded-xl border border-gray-3 p-4">
              <p className="text-xs text-dark-5 uppercase mb-1">Doanh thu bán hàng</p>
              <p className="text-xl font-bold text-blue">{totalSales.toLocaleString("vi-VN")}đ</p>
            </div>
            <div className="bg-white rounded-xl border border-gray-3 p-4">
              <p className="text-xs text-dark-5 uppercase mb-1">Doanh thu sửa chữa</p>
              <p className="text-xl font-bold text-green">{totalRepair.toLocaleString("vi-VN")}đ</p>
            </div>
            <div className="bg-white rounded-xl border border-gray-3 p-4">
              <p className="text-xs text-dark-5 uppercase mb-1">Tổng doanh thu</p>
              <p className="text-xl font-bold text-dark">{(totalSales + totalRepair).toLocaleString("vi-VN")}đ</p>
            </div>
          </div>

          {/* Monthly chart */}
          <BarChart
            bars={monthBars}
            labels={MONTH_LABELS}
            title={`Doanh thu theo tháng — ${year}`}
          />

          {/* Weekly chart when month selected */}
          {isMonthView && weekBars.length > 0 && (
            <BarChart
              bars={weekBars}
              labels={weekBars.map((_, i) => `Tuần ${i + 1}`)}
              title={`Doanh thu theo tuần — Tháng ${month}/${year}`}
            />
          )}

          {/* Top products */}
          {data.top_products.length > 0 && (
            <div className="bg-white rounded-xl border border-gray-3 p-5">
              <p className="text-sm font-medium text-dark mb-4">Sản phẩm bán chạy</p>
              <div className="space-y-2">
                {data.top_products.map((p, i) => (
                  <div key={p.product_id} className="flex items-center gap-3 text-sm">
                    <span className="w-5 text-dark-5 text-right shrink-0">{i + 1}.</span>
                    <span className="flex-1 text-dark truncate">{p.product_name}</span>
                    <span className="text-dark-5 shrink-0">×{p.quantity_sold}</span>
                    <span className="font-medium text-dark shrink-0 w-28 text-right">
                      {p.revenue.toLocaleString("vi-VN")}đ
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default AnalyticsTab;
