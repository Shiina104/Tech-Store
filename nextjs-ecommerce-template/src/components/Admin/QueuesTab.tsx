"use client";

import { useCallback, useEffect, useState } from "react";
import { adminListQueues, adminListBranches, AdminBranch } from "@/services/admin.api";

interface QueueTicket {
  id: number;
  queue_number: number;
  customer_display_name?: string;
  branch_name?: string;
  status: string;
  created_at: string;
  call_time?: string;
  service_type?: string;
}

const STATUS_LABELS: Record<string, string> = {
  waiting: "Chờ", 
  calling: "Đang gọi", 
  serving: "Đang phục vụ",
  completed: "Hoàn thành", 
  cancelled: "Đã huỷ",
};
const STATUS_CLASS: Record<string, string> = {
  waiting: "bg-yellow-light-4 text-yellow", 
  calling: "bg-blue/10 text-blue",
  serving: "bg-orange-light-6 text-orange-dark", 
  completed: "bg-green-light-6 text-green",
  cancelled: "bg-red-light-6 text-red",
};

const ROW_CLASS: Record<string, string> = {
  waiting: "border-l-4 border-l-yellow bg-yellow-light-4/30",
  calling: "border-l-4 border-l-blue bg-blue/5",
  serving: "border-l-4 border-l-green bg-green-light-6/50",
  completed: "",
  cancelled: "border-l-4 border-l-red bg-red-light-6 opacity-70",
};

const QueuesTab = () => {
  const [tickets, setTickets] = useState<QueueTicket[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState("");
  const [branchFilter, setBranchFilter] = useState("");
  const [branches, setBranches] = useState<AdminBranch[]>([]);
  const [loading, setLoading] = useState(false);
  const PAGE_SIZE = 20;

  useEffect(() => {
    adminListBranches({ page_size: "100" }).then((r) => setBranches(r.results)).catch(() => {});
  }, []);

  useEffect(() => { setPage(1); }, [statusFilter, branchFilter]);

  const load = useCallback(() => {
    setLoading(true);
    const params: Record<string, string> = { page: String(page), page_size: String(PAGE_SIZE) };
    if (statusFilter) params.status = statusFilter;
    if (branchFilter) params.branch = branchFilter;
    adminListQueues(params)
      .then((r) => { setTickets((r.results ?? []) as QueueTicket[]); setTotal(r.count); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [page, statusFilter, branchFilter]);

  useEffect(() => { load(); }, [load]);

  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <div className="space-y-4">
      <div className="flex gap-3 items-center flex-wrap">
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="border border-gray-3 rounded-lg px-3 py-2 text-sm bg-white">
          <option value="">Tất cả trạng thái</option>
          {Object.entries(STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select value={branchFilter} onChange={(e) => setBranchFilter(e.target.value)} className="border border-gray-3 rounded-lg px-3 py-2 text-sm bg-white">
          <option value="">Tất cả chi nhánh</option>
          {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
        </select>
        <button onClick={load} className="px-4 py-2 border border-gray-3 rounded-lg text-sm hover:border-blue">↻ Làm mới</button>
        <span className="ml-auto text-sm text-dark-5">Tổng: {total}</span>
      </div>

      <div className="bg-white rounded-xl border border-gray-3 overflow-hidden">
        <div className="hidden md:flex px-5 py-3 bg-gray-2 border-b border-gray-3 gap-3 text-2xs font-medium text-dark-5 uppercase">
          <div className="w-[80px]">Số thứ tự</div>
          <div className="flex-1">Khách hàng</div>
          <div className="w-[140px]">Chi nhánh</div>
          <div className="w-[110px]">Trạng thái</div>
          <div className="w-[120px]">Ngày tạo</div>
          <div className="w-[120px]">Giờ gọi</div>
        </div>
        {loading ? (
          <p className="text-center text-dark-5 py-10">Đang tải...</p>
        ) : tickets.length === 0 ? (
          <p className="text-center text-dark-5 py-10">Không có phiếu hàng đợi</p>
        ) : tickets.map((t) => (
          <div key={t.id} className={`flex flex-wrap md:flex-nowrap items-center gap-3 px-5 py-3 border-b border-gray-3 last:border-0 transition-colors ${ROW_CLASS[t.status] ?? ""}`.trim()}>
            <div className="w-[80px] shrink-0 text-base font-bold text-blue text-center">#{t.queue_number}</div>
            <div className="flex-1 min-w-0 text-sm text-dark truncate">{t.customer_display_name || "—"}</div>
            <div className="w-[140px] shrink-0 text-xs text-dark-5">{t.branch_name || "—"}</div>
            <div className="w-[110px] shrink-0">
              <span className={`text-xs px-2 py-0.5 rounded-full ${STATUS_CLASS[t.status] ?? "bg-gray-2 text-dark-5"}`}>
                {STATUS_LABELS[t.status] ?? t.status}
              </span>
            </div>
            <div className="w-[120px] shrink-0 text-xs text-dark-5">{new Date(t.created_at).toLocaleString("vi-VN")}</div>
            <div className="w-[120px] shrink-0 text-xs text-dark-5">{t.call_time ? new Date(t.call_time).toLocaleString("vi-VN") : "—"}</div>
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

export default QueuesTab;
