"use client";

import { useCallback, useEffect, useState } from "react";
import apiClient from "@/services/api.client";
import { adminListBranches, AdminBranch, PagedResult } from "@/services/admin.api";

interface OrderLog {
  id: number;
  order: number;
  actor: number | null;
  actor_name: string | null;
  action: string;
  action_display: string;
  old_value: string | null;
  new_value: string | null;
  note: string | null;
  created_at: string;
}

const ACTION_CLASS: Record<string, string> = {
  created:           "bg-blue/10 text-blue",
  accepted:          "bg-green-light-6 text-green",
  status_change:     "bg-yellow-light-4 text-yellow-dark",
  payment_confirmed: "bg-green-light-5 text-green-dark",
  shipping_update:   "bg-blue/10 text-blue",
  cancelled:         "bg-red-light-6 text-red",
};

const PAGE_SIZE = 20;

const OrderLogsTab = ({ branchManagerMode = false }: { branchManagerMode?: boolean }) => {
  const [logs, setLogs] = useState<OrderLog[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [actionFilter, setActionFilter] = useState("");
  const [branchFilter, setBranchFilter] = useState("");
  const [orderIdFilter, setOrderIdFilter] = useState("");
  const [branches, setBranches] = useState<AdminBranch[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!branchManagerMode)
      adminListBranches({ page_size: "100" }).then((r) => setBranches(r.results)).catch(() => {});
  }, [branchManagerMode]);

  useEffect(() => { setPage(1); }, [actionFilter, branchFilter, orderIdFilter]);

  const load = useCallback(() => {
    setLoading(true);
    const params: Record<string, string> = { page: String(page), page_size: String(PAGE_SIZE) };
    if (actionFilter) params.action = actionFilter;
    if (branchFilter) params.branch = branchFilter;
    if (orderIdFilter) params.order_id = orderIdFilter;
    apiClient.get("/order-logs/", { params })
      .then((r) => {
        const data = r.data as PagedResult<OrderLog>;
        setLogs(data.results ?? []);
        setTotal(data.count);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [page, actionFilter, branchFilter, orderIdFilter]);

  useEffect(() => { load(); }, [load]);

  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <div className="space-y-4">
      <div className="flex gap-3 items-center flex-wrap">
        <input
          value={orderIdFilter}
          onChange={(e) => setOrderIdFilter(e.target.value)}
          placeholder="Mã đơn hàng..."
          className="border border-gray-3 rounded-lg px-3 py-2 text-sm w-36"
        />
        <select value={actionFilter} onChange={(e) => setActionFilter(e.target.value)} className="border border-gray-3 rounded-lg px-3 py-2 text-sm bg-white">
          <option value="">Tất cả thao tác</option>
          <option value="created">Tạo đơn</option>
          <option value="accepted">Nhận đơn</option>
          <option value="status_change">Đổi trạng thái</option>
          <option value="payment_confirmed">Xác nhận TT</option>
          <option value="shipping_update">Cập nhật vận chuyển</option>
          <option value="cancelled">Hủy đơn</option>
        </select>
        {!branchManagerMode && (
          <select value={branchFilter} onChange={(e) => setBranchFilter(e.target.value)} className="border border-gray-3 rounded-lg px-3 py-2 text-sm bg-white">
            <option value="">Tất cả chi nhánh</option>
            {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
        )}
        <button onClick={load} className="px-4 py-2 border border-gray-3 rounded-lg text-sm hover:border-blue">↻ Làm mới</button>
        <span className="ml-auto text-sm text-dark-5">Tổng: {total}</span>
      </div>

      <div className="bg-white rounded-xl border border-gray-3 overflow-hidden">
        <div className="hidden md:flex px-5 py-3 bg-gray-2 border-b border-gray-3 gap-3 text-xs font-medium text-dark-5 uppercase">
          <div className="w-[70px]">Mã ĐH</div>
          <div className="w-[130px]">Thao tác</div>
          <div className="w-[120px]">Người thực hiện</div>
          <div className="w-[110px]">Cũ</div>
          <div className="w-[110px]">Mới</div>
          <div className="flex-1">Ghi chú</div>
          <div className="w-[140px]">Thời gian</div>
        </div>
        {loading ? (
          <p className="text-center text-dark-5 py-10">Đang tải...</p>
        ) : logs.length === 0 ? (
          <p className="text-center text-dark-5 py-10">Không có lịch sử</p>
        ) : logs.map((l) => (
          <div key={l.id} className="flex flex-wrap md:flex-nowrap items-center gap-3 px-5 py-3 border-b border-gray-3 last:border-0">
            <div className="w-[70px] shrink-0 font-bold text-blue text-sm">#{l.order}</div>
            <div className="w-[130px] shrink-0">
              <span className={`text-xs px-2 py-0.5 rounded-full ${ACTION_CLASS[l.action] ?? "bg-gray-2 text-dark-5"}`}>
                {l.action_display}
              </span>
            </div>
            <div className="w-[120px] shrink-0 text-xs text-dark">{l.actor_name || "—"}</div>
            <div className="w-[110px] shrink-0 text-xs text-dark-5">{l.old_value || "—"}</div>
            <div className="w-[110px] shrink-0 text-xs text-dark">{l.new_value || "—"}</div>
            <div className="flex-1 min-w-0 text-xs text-dark-5 truncate">{l.note || "—"}</div>
            <div className="w-[140px] shrink-0 text-xs text-dark-5">{new Date(l.created_at).toLocaleString("vi-VN")}</div>
          </div>
        ))}
      </div>

      {totalPages > 1 && (
        <div className="flex justify-center gap-2">
          <button disabled={page === 1} onClick={() => setPage(p => p - 1)} className="px-3 py-1.5 text-xs border border-gray-3 rounded-[5px] disabled:opacity-40">← Trước</button>
          <span className="px-3 py-1.5 text-xs">{page}/{totalPages}</span>
          <button disabled={page === totalPages} onClick={() => setPage(p => p + 1)} className="px-3 py-1.5 text-xs border border-gray-3 rounded-[5px] disabled:opacity-40">Tiếp →</button>
        </div>
      )}
    </div>
  );
};

export default OrderLogsTab;
