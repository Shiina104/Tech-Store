"use client";

import { useEffect, useState } from "react";
import { BranchAnalytics, WeeklyRevenue, fetchBranchAnalytics } from "@/services/staff.api";
import { fmtMoney, MONTH_LABELS } from "./helpers";

// ─── Simple bar chart rendered with CSS ──────────────────────────────────────

type BarChartProps = {
  data: BranchAnalytics["revenue_by_month"];
};

const RevenueBarChart = ({ data }: BarChartProps) => {
  const maxVal = Math.max(
    ...data.map((d) => d.sales_revenue + d.repair_revenue),
    1,
  );

  return (
    <div className="w-full">
      {/* Bars */}
      <div className="flex gap-1 h-48 border-b border-gray-3">
        {data.map((d, i) => {
          const salesH = Math.round((d.sales_revenue / maxVal) * 100);
          const repairH = Math.round((d.repair_revenue / maxVal) * 100);
          return (
            <div key={i} className="flex-1 flex flex-col justify-end items-center gap-px group relative">
              {/* Tooltip */}
              <div className="absolute bottom-full mb-1 hidden group-hover:flex flex-col items-center z-10">
                <div className="bg-dark text-white text-xs rounded px-2 py-1 whitespace-nowrap leading-relaxed">
                  <div className="text-blue-light-3">Bán hàng: {fmtMoney(d.sales_revenue)}</div>
                  <div className="text-yellow">Sửa chữa: {fmtMoney(d.repair_revenue)}</div>
                </div>
                <div className="w-0 h-0 border-l-4 border-r-4 border-t-4 border-l-transparent border-r-transparent border-t-dark" />
              </div>
              {/* Repair bar */}
              <div
                className="w-full bg-yellow-dark rounded-t-sm transition-all duration-300"
                style={{ height: `${repairH}%`, minHeight: repairH > 0 ? 2 : 0 }}
              />
              {/* Sales bar */}
              <div
                className="w-full bg-blue rounded-t-sm transition-all duration-300"
                style={{ height: `${salesH}%`, minHeight: salesH > 0 ? 2 : 0 }}
              />
            </div>
          );
        })}
      </div>
      {/* X labels */}
      <div className="flex gap-1 mt-1">
        {MONTH_LABELS.map((m, i) => (
          <div key={i} className="flex-1 text-center text-xs text-gray-5">
            {m}
          </div>
        ))}
      </div>
      {/* Legend */}
      <div className="flex gap-4 mt-3 justify-center text-xs text-gray-5">
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm bg-blue inline-block" />
          Bán hàng
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm bg-yellow-dark inline-block" />
          Sửa chữa
        </span>
      </div>
    </div>
  );
};

// ─── Weekly bar chart ───────────────────────────────────────────────────────

type WeekBarChartProps = {
  data: WeeklyRevenue[];
};

const RevenueWeekBarChart = ({ data }: WeekBarChartProps) => {
  const maxVal = Math.max(
    ...data.map((d) => d.sales_revenue + d.repair_revenue),
    1,
  );

  return (
    <div className="w-full">
      {/* Bars */}
      <div className="flex gap-2 h-48 border-b border-gray-3">
        {data.map((d) => {
          const salesH = Math.round((d.sales_revenue / maxVal) * 100);
          const repairH = Math.round((d.repair_revenue / maxVal) * 100);
          return (
            <div key={d.week} className="flex-1 flex flex-col justify-end items-center gap-px group relative">
              {/* Tooltip */}
              <div className="absolute bottom-full mb-1 hidden group-hover:flex flex-col items-center z-10">
                <div className="bg-dark text-white text-xs rounded px-2 py-1 whitespace-nowrap leading-relaxed">
                  <div className="text-blue-light-3">Bán hàng: {fmtMoney(d.sales_revenue)}</div>
                  <div className="text-yellow">Sửa chữa: {fmtMoney(d.repair_revenue)}</div>
                </div>
                <div className="w-0 h-0 border-l-4 border-r-4 border-t-4 border-l-transparent border-r-transparent border-t-dark" />
              </div>
              {/* Repair bar */}
              <div
                className="w-full bg-yellow-dark rounded-t-sm transition-all duration-300"
                style={{ height: `${repairH}%`, minHeight: repairH > 0 ? 2 : 0 }}
              />
              {/* Sales bar */}
              <div
                className="w-full bg-blue rounded-t-sm transition-all duration-300"
                style={{ height: `${salesH}%`, minHeight: salesH > 0 ? 2 : 0 }}
              />
            </div>
          );
        })}
      </div>
      {/* X labels */}
      <div className="flex gap-2 mt-1">
        {data.map((d) => (
          <div key={d.week} className="flex-1 text-center text-xs text-gray-5">
            Tuần {d.week}
          </div>
        ))}
      </div>
      {/* Legend */}
      <div className="flex gap-4 mt-3 justify-center text-xs text-gray-5">
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm bg-blue inline-block" />
          Bán hàng
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm bg-yellow-dark inline-block" />
          Sửa chữa
        </span>
      </div>
    </div>
  );
};

// ─── Analytics Tab ────────────────────────────────────────────────────────────

const AnalyticsTab = () => {
  const currentYear = new Date().getFullYear();
  const [year, setYear] = useState(currentYear);
  const [month, setMonth] = useState<number | "">("");
  const [data, setData] = useState<BranchAnalytics | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    fetchBranchAnalytics({ year, month: month !== "" ? month : undefined })
      .then(setData)
      .finally(() => setLoading(false));
  }, [year, month]);

  const isMonthView = month !== "";

  const chartData = isMonthView ? data?.revenue_by_week ?? [] : data?.revenue_by_month ?? [];

  const totalSales = chartData.reduce((s, d) => s + d.sales_revenue, 0);
  const totalRepairs = chartData.reduce((s, d) => s + d.repair_revenue, 0);

  const yearOptions = [currentYear, currentYear - 1, currentYear - 2, currentYear - 3];

  return (
    <div className="space-y-8">
      {/* Selectors */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <label className="text-sm text-gray-500 font-medium">Năm</label>
          <select
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            className="border border-gray-3 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue"
          >
            {yearOptions.map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-2">
          <label className="text-sm text-gray-500 font-medium">Tháng</label>
          <select
            value={month}
            onChange={(e) =>
              setMonth(e.target.value ? Number(e.target.value) : "")
            }
            className="border border-gray-3 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue"
          >
            <option value="">Cả năm</option>
            {MONTH_LABELS.map((m, i) => (
              <option key={i + 1} value={i + 1}>
                {m}/{year}
              </option>
            ))}
          </select>
        </div>
        {loading && <span className="text-xs text-gray-400">Đang tải...</span>}
      </div>

      {/* Revenue chart */}
      <div className="bg-white border border-gray-3 rounded-xl p-5">
        <div className="flex items-start justify-between mb-4 flex-wrap gap-3">
          <h2 className="font-semibold text-dark text-base">
            {isMonthView
              ? `Doanh thu theo tuần — Tháng ${month}/${year}`
              : `Doanh thu theo tháng — ${year}`}
          </h2>
          <div className="flex gap-4 text-sm">
            <div className="text-center">
              <p className="text-xs text-gray-400">Bán hàng</p>
              <p className="font-bold text-blue">{fmtMoney(totalSales)}</p>
            </div>
            <div className="text-center">
              <p className="text-xs text-gray-400">Sửa chữa</p>
              <p className="font-bold text-yellow-dark">{fmtMoney(totalRepairs)}</p>
            </div>
            <div className="text-center">
              <p className="text-xs text-gray-400">Tổng</p>
              <p className="font-bold text-dark">{fmtMoney(totalSales + totalRepairs)}</p>
            </div>
          </div>
        </div>
        {data ? (
          isMonthView && data.revenue_by_week ? (
            <RevenueWeekBarChart data={data.revenue_by_week} />
          ) : !isMonthView ? (
            <RevenueBarChart data={data.revenue_by_month} />
          ) : (
            <div className="h-48 flex items-center justify-center text-gray-300 text-sm">
              Không có dữ liệu
            </div>
          )
        ) : (
          <div className="h-48 flex items-center justify-center text-gray-300 text-sm">
            Không có dữ liệu
          </div>
        )}
      </div>

      {/* Top products */}
      <div className="bg-white border border-gray-3 rounded-xl p-5">
        <h2 className="font-semibold text-dark text-base mb-4">
          Sản phẩm bán chạy —{" "}
          {month !== "" ? `${MONTH_LABELS[Number(month) - 1]}/${year}` : `Cả năm ${year}`}
        </h2>

        {data && data.top_products.length === 0 && (
          <p className="text-gray-400 text-sm text-center py-6">Chưa có dữ liệu bán hàng.</p>
        )}

        {data && data.top_products.length > 0 && (
          <div className="space-y-3">
            {data.top_products.map((p, idx) => {
              const maxQty = data.top_products[0].quantity_sold;
              const pct = Math.round((p.quantity_sold / maxQty) * 100);
              return (
                <div key={p.product_id} className="flex items-center gap-3">
                  <span className="w-6 text-center text-sm font-bold text-gray-400">
                    {idx + 1}
                  </span>
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium text-dark truncate max-w-[240px]">
                        {p.product_name}
                      </span>
                      <span className="text-xs text-gray-400 ml-2 shrink-0">
                        {p.quantity_sold} cái · {fmtMoney(p.revenue)}
                      </span>
                    </div>
                    <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue rounded-full transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default AnalyticsTab;
