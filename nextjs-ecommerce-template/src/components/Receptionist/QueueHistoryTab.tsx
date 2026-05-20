"use client";

import { useState, useEffect, useCallback, useRef, forwardRef, useImperativeHandle } from "react";
import { fetchQueueTicketsPaged, QueueTicket } from "@/services/queue.api";
import { QUEUE_STATUS, QUEUE_STATUS_CLASS, fmtTime } from "./helpers";

const PAGE_SIZE = 20;

type StatusFilter = "completed,cancelled" | "completed" | "cancelled";

const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: "completed,cancelled", label: "Tất cả" },
  { value: "completed", label: "Hoàn thành" },
  { value: "cancelled", label: "Đã hủy" },
];

const QueueHistoryTab = forwardRef<{ refresh: () => void }>(function QueueHistoryTab(_, ref) {
  const [tickets, setTickets] = useState<QueueTicket[]>([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("completed,cancelled");
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const load = useCallback(async (p: number, q: string, sf: StatusFilter) => {
    setLoading(true);
    try {
      const params: Record<string, string> = { status: sf, mode: "takeon" };
      if (q.trim()) params.search = q.trim();
      const { results, count } = await fetchQueueTicketsPaged(p, PAGE_SIZE, params);
      setTickets(results);
      setTotal(count);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(1, "", "completed,cancelled"); }, [load]);

  useImperativeHandle(ref, () => ({
    refresh: () => { setPage(1); load(1, search, statusFilter); },
  }), [load, search, statusFilter]);

  const goTo = (p: number) => {
    setPage(p);
    load(p, search, statusFilter);
  };

  const handleSearch = (val: string) => {
    setSearch(val);
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => {
      setPage(1);
      load(1, val, statusFilter);
    }, 400);
  };

  const handleStatusFilter = (sf: StatusFilter) => {
    setStatusFilter(sf);
    setPage(1);
    load(1, search, sf);
  };

  const totalPages = Math.ceil(total / PAGE_SIZE);
  const start = (page - 1) * PAGE_SIZE;

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-bold text-dark">Lịch sử hàng chờ</h2>
      </div>

      {/* Search + Filter */}
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <input
          type="text"
          value={search}
          onChange={(e) => handleSearch(e.target.value)}
          placeholder="Tìm theo tên hoặc SĐT..."
          className="flex-1 min-w-[200px] border border-gray-3 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue"
        />
        <div className="flex gap-1 bg-gray-1 border border-gray-3 rounded-lg p-1">
          {STATUS_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              onClick={() => handleStatusFilter(opt.value)}
              className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                statusFilter === opt.value
                  ? "bg-white text-dark shadow-sm"
                  : "text-gray-500 hover:text-dark"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {loading && <p className="text-gray-400 text-sm">Đang tải...</p>}

      {!loading && tickets.length === 0 && (
        <p className="text-gray-400 text-sm text-center py-8">Không tìm thấy vé nào</p>
      )}

      {tickets.length > 0 && (
        <>
          <div className="overflow-x-auto rounded-xl border border-gray-3">
            <table className="w-full text-sm">
              <thead className="bg-gray-1 text-dark font-medium">
                <tr>
                  <th className="px-4 py-3 text-left">Số</th>
                  <th className="px-4 py-3 text-left">Khách hàng</th>
                  <th className="px-4 py-3 text-left">SĐT</th>
                  <th className="px-4 py-3 text-left">Thời gian</th>
                  <th className="px-4 py-3 text-left">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-3">
                {tickets.map((t) => (
                  <tr key={t.id} className="hover:bg-gray-1/50">
                    <td className="px-4 py-2.5 font-semibold text-dark">#{t.queue_number}</td>
                    <td className="px-4 py-2.5">{t.customer_display_name}</td>
                    <td className="px-4 py-2.5 text-gray-500">{t.customer_phone ?? "—"}</td>
                    <td className="px-4 py-2.5 text-gray-500">{fmtTime(t.created_at)}</td>
                    <td className="px-4 py-2.5">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${QUEUE_STATUS_CLASS[t.status]}`}>
                        {t.status === "completed" ? "✓ " : "✕ "}{QUEUE_STATUS[t.status]}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between mt-3 text-sm text-gray-500">
            <span>{start + 1}–{Math.min(start + PAGE_SIZE, total)} / {total} vé</span>
            {totalPages > 1 && (
              <div className="flex gap-1.5">
                <button
                  onClick={() => goTo(Math.max(1, page - 1))}
                  disabled={page === 1}
                  className="px-3 py-1 rounded border border-gray-3 hover:bg-gray-1 disabled:opacity-40"
                >
                  ← Trước
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                  <button
                    key={p}
                    onClick={() => goTo(p)}
                    className={`px-3 py-1 rounded border transition-colors ${
                      p === page ? "bg-blue text-white border-blue" : "border-gray-3 hover:bg-gray-1"
                    }`}
                  >
                    {p}
                  </button>
                ))}
                <button
                  onClick={() => goTo(Math.min(totalPages, page + 1))}
                  disabled={page === totalPages}
                  className="px-3 py-1 rounded border border-gray-3 hover:bg-gray-1 disabled:opacity-40"
                >
                  Sau →
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
});

export default QueueHistoryTab;