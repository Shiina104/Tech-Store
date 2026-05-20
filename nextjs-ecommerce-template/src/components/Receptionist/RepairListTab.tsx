"use client";

import { useState, useEffect, useCallback, forwardRef, useImperativeHandle } from "react";
import { useRouter } from "next/navigation";
import { fetchRepairTicketsPaged, RepairTicket } from "@/services/repair.api";
import {
  REPAIR_STATUS,
  REPAIR_STATUS_CLASS,
  PAYMENT_STATUS,
  fmtDate,
} from "./helpers";

const RepairListTab = forwardRef<{ refresh: () => void }>(function RepairListTab(_, ref) {
  const router = useRouter();
  const [tickets, setTickets] = useState<RepairTicket[]>([]);
  const [loading, setLoading] = useState(false);
  const [repairStatus, setRepairStatus] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const PAGE_SIZE = 20;

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 400);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    setCurrentPage(1);
  }, [repairStatus, paymentStatus, debouncedSearch]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = { page: String(currentPage) };
      if (repairStatus) params.repair_status = repairStatus;
      if (paymentStatus) params.payment_status = paymentStatus;
      if (debouncedSearch) params.search = debouncedSearch;
      const data = await fetchRepairTicketsPaged(params);
      setTickets(data.results);
      setTotalCount(data.count);
    } finally {
      setLoading(false);
    }
  }, [repairStatus, paymentStatus, currentPage, debouncedSearch]);

  useEffect(() => { load(); }, [load]);
  useImperativeHandle(ref, () => ({ refresh: load }), [load]);

  const totalPages = Math.ceil(totalCount / PAGE_SIZE);

  return (
    <div>
      <div className="mb-4 mt-2">
        <h2 className="text-xl font-bold text-dark">Phiếu sửa chữa</h2>
      </div>
      <div className="flex flex-wrap gap-3 mb-5">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Tìm mã phiếu, tên, sđt..."
          className="flex-1 min-w-[200px] border border-gray-3 rounded-[5px] px-3 py-2 text-sm bg-white focus:outline-none focus:border-blue"
        />
        <select
          value={repairStatus}
          onChange={(e) => setRepairStatus(e.target.value)}
          className="border border-gray-3 rounded-[5px] px-3 py-2 text-sm bg-white text-dark focus:outline-none focus:border-blue"
        >
          <option value="">Trạng thái sửa</option>
          <option value="reception">Tiếp nhận</option>
          <option value="repairing">Đang sửa</option>
          <option value="repaired">Sửa xong</option>
          <option value="completed">Hoàn thành</option>
          <option value="cancelled">Đã hủy</option>
        </select>
        <select
          value={paymentStatus}
          onChange={(e) => setPaymentStatus(e.target.value)}
          className="border border-gray-3 rounded-[5px] px-3 py-2 text-sm bg-white text-dark focus:outline-none focus:border-blue"
        >
          <option value="">Trạng thái thanh toán</option>
          <option value="paid">Đã thanh toán</option>
          <option value="unpaid">Chưa thanh toán</option>
          <option value="cancelled">Đã hủy</option>
        </select>
      </div>

      {loading && <p className="text-gray-400 text-sm">Đang tải...</p>}
      {tickets.length === 0 && !loading && (
        <p className="text-gray-400 text-sm text-center py-8">
          {search.trim() ? "Không tìm thấy phiếu nào" : "Không có phiếu sửa chữa nào"}
        </p>
      )}

      <div className="space-y-3">
        {tickets.map((t) => (
          <div
            key={t.id}
            className="border border-gray-3 rounded-xl bg-white p-4 hover:shadow-sm transition-shadow cursor-pointer"
            onClick={() => router.push(`/receptionist/repair/${t.id}`)}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-bold text-dark">#{t.id}</span>
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${REPAIR_STATUS_CLASS[t.repair_status]}`}>
                    {REPAIR_STATUS[t.repair_status]}
                  </span>
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${t.payment_status === "paid" ? "text-green-600 bg-green-50" : "text-orange-600 bg-orange-50"}`}>
                    {PAYMENT_STATUS[t.payment_status]}
                  </span>
                </div>
                <p className="text-sm font-medium text-dark">{t.customer_display_name} {t.customer_phone ? `• ${t.customer_phone}` : ""}</p>
                <p className="text-sm text-gray-500">{t.product_name ?? t.product_description ?? "—"}</p>
                {t.technician_name && <p className="text-xs text-gray-400 mt-0.5">KTV: {t.technician_name}</p>}
              </div>
              <div className="flex flex-col items-end gap-2 shrink-0">
                <span className="text-xs text-gray-400 whitespace-nowrap">{fmtDate(t.created_at)}</span>
                <button
                  onClick={(e) => { e.stopPropagation(); router.push(`/receptionist/repair/${t.id}`); }}
                  className="text-xs bg-blue-50 text-blue-700 border border-blue-200 px-3 py-1.5 rounded-md hover:bg-blue-100 font-medium"
                >
                  ✏️ Chỉnh sửa
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Pagination */}
      {!loading && totalPages > 1 && (
        <div className="flex items-center justify-between px-1 py-3 mt-4">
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
  );
});

export default RepairListTab;
