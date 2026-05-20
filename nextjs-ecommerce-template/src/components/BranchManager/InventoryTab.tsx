"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ProductStock,
  StockLog,
  fetchBranchStocksPaged,
  fetchStockLogs,
} from "@/services/stock.api";
import { getStoredUser } from "@/services/auth.api";
import { fmtDate, CHANGE_TYPE_MAP } from "./helpers";

const PAGE_SIZE = 20;

const InventoryTab = () => {
  const router = useRouter();
  const currentUser = getStoredUser();
  const branchId = currentUser?.staff_profile?.branch as number | undefined;

  const [stocks, setStocks] = useState<ProductStock[]>([]);
  const [logs, setLogs] = useState<StockLog[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [showLow, setShowLow] = useState(false);
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  const firstMount = useRef(true);
  useEffect(() => {
    if (firstMount.current) { firstMount.current = false; return; }
    setPage(1);
  }, [search, showLow]);

  useEffect(() => {
    if (!branchId) return;
    const t = setTimeout(() => {
      setLoading(true);
      const params: Record<string, string> = {
        branch_id: String(branchId),
        page: String(page),
      };
      if (search.trim()) params.q = search.trim();
      if (showLow) params.low_stock = "5";
      fetchBranchStocksPaged(params)
        .then((d) => { setStocks(d.results); setTotalCount(d.count); })
        .finally(() => setLoading(false));
    }, 350);
    return () => clearTimeout(t);
  }, [branchId, page, search, showLow]);

  useEffect(() => {
    if (!branchId) return;
    fetchStockLogs({ branch_id: String(branchId) }).then(setLogs);
  }, [branchId]);

  if (!branchId) {
    return <p className="text-red-400 text-sm">Không xác định được chi nhánh.</p>;
  }

  return (
    <div className="space-y-6">
      {/* Stock list */}
      <div>
        <div className="flex items-center gap-3 mb-4 flex-wrap">
          <h2 className="font-semibold text-dark text-xl flex-1">Tồn kho chi nhánh</h2>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm sản phẩm..."
            className="border border-gray-3 rounded-lg px-3 py-2 text-sm w-48 focus:outline-none focus:border-blue"
          />
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={showLow}
              onChange={(e) => setShowLow(e.target.checked)}
            />
            Tồn kho thấp (&le;5)
          </label>
          <button
            onClick={() => router.push("/branch-manager/stock/import?is_import=true")}
            className="bg-blue text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-dark whitespace-nowrap"
          >
            + Nhập hàng
          </button>
        </div>

        {loading && <p className="text-gray-400 text-sm">Đang tải...</p>}
        {!loading && stocks.length === 0 && (
          <p className="text-gray-400 text-sm text-center py-8">Không có sản phẩm nào trong kho</p>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-3 text-gray-500 text-left">
                <th className="pb-2 pr-4 font-medium">Sản phẩm</th>
                <th className="pb-2 pr-4 font-medium text-center">Số lượng</th>
                <th className="pb-2 font-medium"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-3">
              {stocks.map((s) => (
                <tr key={s.id} className={s.quantity <= 5 ? "bg-red-50" : ""}>
                  <td className="py-3 pr-4 font-medium text-dark">{s.product_name}</td>
                  <td className="py-3 pr-4 text-center">
                    <span className={`font-bold ${s.quantity <= 5 ? "text-red-600" : "text-dark"}`}>
                      {s.quantity}
                    </span>
                    {s.quantity <= 5 && (
                      <span className="ml-1 text-xs text-red-400">⚠</span>
                    )}
                  </td>
                  <td className="py-3 text-right">
                    <button
                      onClick={() =>
                        router.push(
                          `/branch-manager/stock/import?product_id=${s.product}&product_name=${encodeURIComponent(s.product_name)}&current_qty=${s.quantity}`,
                        )
                      }
                      className="text-xs bg-blue-50 text-blue-700 border border-blue-200 px-3 py-1 rounded-md hover:bg-blue-100"
                    >
                      Cập nhật
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {(totalPages > 1 || totalCount > 0) && (
          <div className="flex items-center justify-between mt-4 flex-wrap gap-3">
            <p className="text-xs text-gray-400">
              Trang {page}/{totalPages} · {totalCount} sản phẩm
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1 || loading}
                className="px-3 py-1.5 text-sm border border-gray-3 rounded-md hover:bg-gray-1 disabled:opacity-50"
              >
                ← Trước
              </button>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages || loading}
                className="px-3 py-1.5 text-sm border border-gray-3 rounded-md hover:bg-gray-1 disabled:opacity-50"
              >
                Sau →
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Stock logs */}
      <div>
        <h3 className="font-semibold text-dark mb-3">Lịch sử nhập/xuất kho</h3>
        {logs.length === 0 && (
          <p className="text-gray-400 text-sm">Chưa có lịch sử kho.</p>
        )}
        <div className="space-y-2">
          {logs.slice(0, 30).map((l) => (
            <div
              key={l.id}
              className="border border-gray-3 rounded-lg px-4 py-3 flex justify-between gap-4"
            >
              <div>
                <p className="text-sm font-medium text-dark">
                  {l.product_name ?? `Sản phẩm #${l.product}`}
                </p>
                <p className="text-xs text-gray-400 mt-0.5">
                  {CHANGE_TYPE_MAP[l.change_type] ?? l.change_type}
                  {l.note ? ` · ${l.note}` : ""}
                </p>
              </div>
              <div className="text-right shrink-0">
                <p
                  className={`font-bold ${
                    l.quantity_change > 0 ? "text-green-600" : "text-red-500"
                  }`}
                >
                  {l.quantity_change > 0 ? "+" : ""}
                  {l.quantity_change}
                </p>
                <p className="text-xs text-gray-400">
                  {l.quantity_before} → {l.quantity_after}
                </p>
                <p className="text-xs text-gray-400">{fmtDate(l.created_at)}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default InventoryTab;
