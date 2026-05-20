"use client";

import { useCallback, useEffect, useState } from "react";
import apiClient from "@/services/api.client";
import { adminListBranches, AdminBranch, PagedResult } from "@/services/admin.api";

interface QueueLog {
  id: number;
  queue_ticket: number;
  receptionist: number | null;
  receptionist_name?: string;
  action: string;
  action_display?: string;
  action_time: string;
  notes: string | null;
}

const ACTION_CLASS: Record<string, string> = {
  call:     "bg-blue/10 text-blue",
  start:    "bg-yellow-light-4 text-yellow-dark",
  complete: "bg-green-light-6 text-green",
  skip:     "bg-gray-2 text-dark-5",
  cancel:   "bg-red-light-6 text-red",
};

const ACTION_LABELS: Record<string, string> = {
  call:     "Gọi số",
  start:    "Bắt đầu phục vụ",
  complete: "Hoàn thành",
  skip:     "Bỏ qua",
  cancel:   "Hủy bỏ",
};

const PAGE_SIZE = 20;

const QueueLogsTab = ({ branchManagerMode = false }: { branchManagerMode?: boolean }) => {
  const [logs, setLogs] = useState<QueueLog[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [actionFilter, setActionFilter] = useState("");
  const [branchFilter, setBranchFilter] = useState("");
  const [ticketIdFilter, setTicketIdFilter] = useState("");
  const [branches, setBranches] = useState<AdminBranch[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!branchManagerMode)
      adminListBranches({ page_size: "100" }).then((r) => setBranches(r.results)).catch(() => {});
  }, [branchManagerMode]);

  useEffect(() => { setPage(1); }, [actionFilter, branchFilter, ticketIdFilter]);

  const load = useCallback(() => {
    setLoading(true);
    const params: Record<string, string> = { page: String(page), page_size: String(PAGE_SIZE) };
    if (actionFilter) params.action = actionFilter;
    if (branchFilter) params.branch = branchFilter;
    if (ticketIdFilter) params.queue_ticket_id = ticketIdFilter;
    apiClient.get("/queue-logs/", { params })
      .then((r) => {
        const data = r.data as PagedResult<QueueLog>;
        setLogs(data.results ?? []);
        setTotal(data.count);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [page, actionFilter, branchFilter, ticketIdFilter]);

  useEffect(() => { load(); }, [load]);

  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <div className="space-y-4">
      <div className="flex gap-3 items-center flex-wrap">
        <input
          value={ticketIdFilter}
          onChange={(e) => setTicketIdFilter(e.target.value)}
          placeholder="Mã phiếu hàng chờ..."
          className="border border-gray-3 rounded-lg px-3 py-2 text-sm w-44"
        />
        <select value={actionFilter} onChange={(e) => setActionFilter(e.target.value)} className="border border-gray-3 rounded-lg px-3 py-2 text-sm bg-white">
          <option value="">Tất cả thao tác</option>
          {Object.entries(ACTION_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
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
          <div className="w-[80px]">Mã phiếu</div>
          <div className="w-[140px]">Thao tác</div>
          <div className="w-[150px]">Lễ tân</div>
          <div className="flex-1">Ghi chú</div>
          <div className="w-[150px]">Thời gian</div>
        </div>
        {loading ? (
          <p className="text-center text-dark-5 py-10">Đang tải...</p>
        ) : logs.length === 0 ? (
          <p className="text-center text-dark-5 py-10">Không có lịch sử</p>
        ) : logs.map((l) => (
          <div key={l.id} className="flex flex-wrap md:flex-nowrap items-center gap-3 px-5 py-3 border-b border-gray-3 last:border-0">
            <div className="w-[80px] shrink-0 font-bold text-blue text-sm">#{l.queue_ticket}</div>
            <div className="w-[140px] shrink-0">
              <span className={`text-xs px-2 py-0.5 rounded-full ${ACTION_CLASS[l.action] ?? "bg-gray-2 text-dark-5"}`}>
                {l.action_display || ACTION_LABELS[l.action] || l.action}
              </span>
            </div>
            <div className="w-[150px] shrink-0 text-xs text-dark">
              {l.receptionist_name || (l.receptionist ? `#${l.receptionist}` : "—")}
            </div>
            <div className="flex-1 min-w-0 text-xs text-dark-5 truncate">{l.notes || "—"}</div>
            <div className="w-[150px] shrink-0 text-xs text-dark-5">{new Date(l.action_time).toLocaleString("vi-VN")}</div>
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

export default QueueLogsTab;
