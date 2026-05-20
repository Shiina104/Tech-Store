"use client";
import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { getStoredUser } from "@/services/auth.api";
import {
  fetchRepairTicketsPaged,
  acceptRepairTicket,
  RepairTicket,
} from "@/services/repair.api";

const REPAIR_STATUS: Record<string, string> = {
  reception: "Tiếp nhận",
  repairing: "Đang sửa",
  completed: "Hoàn thành",
  cancelled: "Đã hủy",
};
const REPAIR_STATUS_CLASS: Record<string, string> = {
  reception: "text-yellow-600 bg-yellow-50",
  repairing: "text-blue-600 bg-blue-50",
  completed: "text-green-600 bg-green-50",
  cancelled: "text-gray-500 bg-gray-100",
};

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString("vi-VN", {
    day: "2-digit", month: "2-digit", year: "numeric",
  });
}

const TechnicianRepairList = () => {
  const router = useRouter();
  const [mode, setMode] = useState<"available" | "takeon">("available");
  const [tickets, setTickets] = useState<RepairTicket[]>([]);
  const [loading, setLoading] = useState(false);
  const [acceptingId, setAcceptingId] = useState<number | null>(null);
  const [msg, setMsg] = useState("");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const PAGE_SIZE = 20;

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 400);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    setCurrentPage(1);
    setSearch("");
    setDebouncedSearch("");
    setStatusFilter("");
  }, [mode]);

  useEffect(() => {
    setCurrentPage(1);
  }, [statusFilter, debouncedSearch]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = { mode, page: String(currentPage) };
      if (statusFilter) params.repair_status = statusFilter;
      if (debouncedSearch) params.search = debouncedSearch;
      const data = await fetchRepairTicketsPaged(params);
      setTickets(data.results);
      setTotalCount(data.count);
    } finally {
      setLoading(false);
    }
  }, [mode, statusFilter, currentPage, debouncedSearch]);

  useEffect(() => {
    const u = getStoredUser();
    if (!u || !["technician", "branch_manager", "admin"].includes(u.role)) {
      router.replace("/");
      return;
    }
    load();
  }, [router, load]);

  const handleAccept = async (id: number) => {
    setAcceptingId(id);
    setMsg("");
    try {
      await acceptRepairTicket(id);
      setMsg("Đã nhận phiếu! Chuyển sang tab 'Của tôi' để xem.");
      setMode("takeon");
    } catch (err: unknown) {
      const e = err as { response?: { data?: { error?: string } } };
      setMsg(e?.response?.data?.error ?? "Không thể nhận phiếu");
    } finally {
      setAcceptingId(null);
    }
  };

  const totalPages = Math.ceil(totalCount / PAGE_SIZE);

  const displayedTickets = tickets;

  return (
    <section className="py-12 bg-gray-2 min-h-screen">
      <div className="max-w-[1000px] mx-auto px-4 sm:px-8">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-dark">Phiếu sửa chữa</h1>
        </div>

        {/* Mode tabs + search/filter */}
        <div className="flex flex-wrap items-center gap-3 mb-6">
          <div className="flex gap-1 bg-white border border-gray-3 rounded-xl p-1">
            {(["available", "takeon"] as const).map((m) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                className={`px-5 py-2 rounded-lg text-sm font-medium transition-colors ${
                  mode === m ? "bg-blue text-white shadow" : "text-dark hover:bg-gray-1"
                }`}
              >
                {m === "available" ? "🔓 Chưa có KTV" : "📋 Của tôi"}
              </button>
            ))}
          </div>
          <div className="ml-auto flex items-center gap-2">
            <button
              onClick={load}
              disabled={loading}
              className="px-4 py-2 text-sm text-dark-5 bg-white border border-gray-3 rounded-lg hover:border-blue hover:text-blue transition-colors"
            >
              ↻ Làm mới
            </button>
          </div>
        </div>

        {mode === "takeon" && (
          <div className="flex flex-wrap gap-3 mb-5">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm mã phiếu, tên khách, thiết bị..."
              className="flex-1 min-w-[200px] border border-gray-3 bg-white rounded-lg px-3 py-2 text-sm w-60 focus:outline-none focus:border-blue"
            />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="border border-gray-3 bg-white rounded-lg px-3 py-2 text-sm"
            >
              <option value="">Tất cả trạng thái</option>
              <option value="repairing">Đang sửa</option>
              <option value="completed">Hoàn thành</option>
              <option value="cancelled">Đã hủy</option>
            </select>
          </div>
        )}

        {msg && (
          <div className="mb-4 px-4 py-2.5 rounded-lg bg-blue/10 text-blue text-sm">{msg}</div>
        )}

        {loading && <p className="text-gray-400 text-sm">Đang tải...</p>}
        {displayedTickets.length === 0 && !loading && (
          <p className="text-gray-400 text-sm text-center py-12 bg-white rounded-xl border border-gray-3">
            {mode === "available" ? "Không có phiếu nào chưa được nhận" : search.trim() ? "Không tìm thấy phiếu nào" : "Bạn chưa nhận phiếu nào"}
          </p>
        )}

        <div className="grid gap-4">
          {displayedTickets.map((t) => (
            <div
              key={t.id}
              className="bg-white rounded-xl border border-gray-3 p-5 hover:shadow-md transition-shadow"
            >
              <div className="flex items-start justify-between gap-4 mb-3">
                <div className="flex items-center gap-3">
                  <span className="text-xl font-black text-blue">#{t.id}</span>
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${REPAIR_STATUS_CLASS[t.repair_status]}`}>
                    {REPAIR_STATUS[t.repair_status]}
                  </span>
                </div>
                <span className="text-xs text-gray-400">{fmtDate(t.created_at)}</span>
              </div>

              <div className="grid sm:grid-cols-2 gap-2 text-sm mb-4">
                <div>
                  <p className="text-xs text-gray-400 mb-0.5">Khách hàng</p>
                  <p className="font-medium text-dark">{t.customer_display_name}</p>
                  {t.customer_phone && <p className="text-gray-500">{t.customer_phone}</p>}
                </div>
                <div>
                  <p className="text-xs text-gray-400 mb-0.5">Thiết bị</p>
                  <p className="font-medium text-dark">{t.product_name ?? t.product_description ?? "—"}</p>
                  {t.issue_description && (
                    <>
                      <p className="text-xs text-gray-400 mb-0.5 mt-2">Vấn đề</p>
                      <p className="text-dark">{t.issue_description}</p>
                    </>
                  )}
                </div>
                {t.estimated_cost && (
                  <div>
                    <p className="text-xs text-gray-400 mb-0.5">Ước tính</p>
                    <p className="text-dark">{Number(t.estimated_cost).toLocaleString("vi-VN")}đ</p>
                  </div>
                )}
              </div>

              <div className="flex gap-3 flex-wrap">
                {mode === "available" && (
                  <button
                    onClick={() => handleAccept(t.id)}
                    disabled={acceptingId === t.id}
                    className="bg-blue text-white px-5 py-2 rounded-lg text-sm font-medium hover:bg-blue-dark disabled:opacity-60"
                  >
                    {acceptingId === t.id ? "Đang nhận..." : "✓ Nhận đơn"}
                  </button>
                )}
                {mode === "takeon" && (
                  <button
                    onClick={() => router.push(`/technician/repair/${t.id}`)}
                    className="bg-blue text-white px-5 py-2 rounded-lg text-sm font-medium hover:bg-blue-dark"
                  >
                    Xem chi tiết →
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Pagination */}
        {!loading && totalPages > 1 && (
          <div className="flex items-center justify-between px-1 py-3 mt-2">
            <p className="text-xs text-dark-5">
              {totalCount} phiếu · Trang {currentPage}/{totalPages}
            </p>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="px-3 py-1.5 text-xs border border-gray-3 rounded-[5px] bg-white hover:border-blue hover:text-blue disabled:opacity-40 disabled:cursor-not-allowed"
              >
                ← Trước
              </button>
              {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                const start = Math.max(1, Math.min(currentPage - 2, totalPages - 4));
                const page = start + i;
                return (
                  <button
                    key={page}
                    onClick={() => setCurrentPage(page)}
                    className={`w-8 h-8 text-xs rounded-[5px] ${
                      page === currentPage
                        ? "bg-blue text-white"
                        : "border border-gray-3 bg-white hover:border-blue hover:text-blue"
                    }`}
                  >
                    {page}
                  </button>
                );
              })}
              <button
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="px-3 py-1.5 text-xs border border-gray-3 rounded-[5px] bg-white hover:border-blue hover:text-blue disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Sau →
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

export default TechnicianRepairList;
