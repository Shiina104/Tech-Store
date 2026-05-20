"use client";

import { useCallback, useEffect, useState } from "react";
import { adminListRepairs, adminListBranches, AdminBranch } from "@/services/admin.api";

interface RepairTicket {
  id: number;
  customer_display_name?: string;
  branch_name?: string;
  technician_name?: string;
  product_name?: string;
  repair_status: string;
  payment_status: string;
  actual_cost?: string;
  created_at: string;
  diagnosis?: string;
  work_logs?: { id: number; note: string; created_at: string; technician_name?: string }[];
}

const REPAIR_STATUS_LABELS: Record<string, string> = {
  reception: "Tiếp nhận", repairing: "Đang sửa", completed: "Hoàn thành", cancelled: "Đã huỷ",
};
const REPAIR_STATUS_CLASS: Record<string, string> = {
  reception: "bg-yellow-light-4 text-yellow", repairing: "bg-blue/10 text-blue",
  completed: "bg-green-light-6 text-green", cancelled: "bg-red-light-6 text-red",
};
const PAYMENT_LABELS: Record<string, string> = { unpaid: "Chưa TT", paid: "Đã TT", cancelled: "Đã huỷ" };

const RepairsTab = () => {
  const [repairs, setRepairs] = useState<RepairTicket[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [repairStatusFilter, setRepairStatusFilter] = useState("");
  const [payFilter, setPayFilter] = useState("");
  const [branchFilter, setBranchFilter] = useState("");
  const [branches, setBranches] = useState<AdminBranch[]>([]);
  const [loading, setLoading] = useState(false);
  const [expanded, setExpanded] = useState<number | null>(null);
  const PAGE_SIZE = 20;

  useEffect(() => {
    adminListBranches({ page_size: "100" }).then((r) => setBranches(r.results)).catch(() => {});
  }, []);

  useEffect(() => { setPage(1); }, [repairStatusFilter, payFilter, branchFilter]);

  const load = useCallback(() => {
    setLoading(true);
    const params: Record<string, string> = { page: String(page), page_size: String(PAGE_SIZE) };
    if (repairStatusFilter) params.repair_status = repairStatusFilter;
    if (payFilter) params.payment_status = payFilter;
    if (branchFilter) params.branch = branchFilter;
    adminListRepairs(params)
      .then((r) => { setRepairs((r.results ?? []) as RepairTicket[]); setTotal(r.count); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [page, repairStatusFilter, payFilter, branchFilter]);

  useEffect(() => { load(); }, [load]);

  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <div className="space-y-4">
      <div className="flex gap-3 items-center flex-wrap">
        <select value={repairStatusFilter} onChange={(e) => setRepairStatusFilter(e.target.value)} className="border border-gray-3 rounded-lg px-3 py-2 text-sm bg-white">
          <option value="">Tất cả trạng thái</option>
          {Object.entries(REPAIR_STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select value={payFilter} onChange={(e) => setPayFilter(e.target.value)} className="border border-gray-3 rounded-lg px-3 py-2 text-sm bg-white">
          <option value="">Tất cả thanh toán</option>
          {Object.entries(PAYMENT_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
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
          <div className="w-[60px]">Mã</div>
          <div className="flex-1">Khách / Sản phẩm</div>
          <div className="w-[130px]">Chi nhánh</div>
          <div className="w-[100px]">KTV</div>
          <div className="w-[110px]">Trạng thái sửa</div>
          <div className="w-[90px]">Thanh toán</div>
          <div className="w-[100px] text-right">Chi phí</div>
          <div className="w-[50px]"></div>
        </div>
        {loading ? (
          <p className="text-center text-dark-5 py-10">Đang tải...</p>
        ) : repairs.length === 0 ? (
          <p className="text-center text-dark-5 py-10">Không có phiếu sửa chữa</p>
        ) : repairs.map((r) => (
          <div key={r.id} className="border-b border-gray-3 last:border-0">
            <div className="flex flex-wrap md:flex-nowrap items-center gap-3 px-5 py-3 hover:bg-gray-1">
              <div className="w-[60px] shrink-0 text-sm font-medium text-blue">#{r.id}</div>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-dark truncate">{r.customer_display_name || "—"}</p>
                <p className="text-xs text-dark-5 truncate">{r.product_name || "—"}</p>
              </div>
              <div className="w-[130px] shrink-0 text-xs text-dark-5">{r.branch_name || "—"}</div>
              <div className="w-[100px] shrink-0 text-xs text-dark-5">{r.technician_name || "—"}</div>
              <div className="w-[110px] shrink-0">
                <span className={`text-xs px-2 py-0.5 rounded-full ${REPAIR_STATUS_CLASS[r.repair_status] ?? "bg-gray-2 text-dark-5"}`}>
                  {REPAIR_STATUS_LABELS[r.repair_status] ?? r.repair_status}
                </span>
              </div>
              <div className="w-[90px] shrink-0 text-xs text-dark-5">{PAYMENT_LABELS[r.payment_status] ?? r.payment_status}</div>
              <div className="w-[100px] shrink-0 text-sm font-medium text-dark text-right">
                {r.actual_cost ? `${Number(r.actual_cost).toLocaleString("vi-VN")}đ` : "—"}
              </div>
              <div className="w-[50px] shrink-0 text-center">
                <button onClick={() => setExpanded(expanded === r.id ? null : r.id)} className="text-xs text-dark-5 hover:text-blue">
                  {expanded === r.id ? "▲" : "▼"}
                </button>
              </div>
            </div>
            {expanded === r.id && (
              <div className="px-5 pb-4 pt-1 bg-gray-2/50 text-sm">
                {r.diagnosis && (
                  <p className="mb-2 text-dark-5"><span className="font-medium text-dark">Chẩn đoán:</span> {r.diagnosis}</p>
                )}
                {r.work_logs && r.work_logs.length > 0 && (
                  <div>
                    <p className="font-medium text-dark mb-1">Nhật ký công việc:</p>
                    <div className="space-y-1">
                      {r.work_logs.map((log) => (
                        <div key={log.id} className="text-xs text-dark-5 border-l-2 border-blue pl-2">
                          <span className="text-dark">{log.technician_name || "KTV"}</span> · {new Date(log.created_at).toLocaleString("vi-VN")}
                          <p className="text-dark mt-0.5">{log.note}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {!r.diagnosis && (!r.work_logs || r.work_logs.length === 0) && (
                  <p className="text-dark-5">Chưa có thông tin chi tiết</p>
                )}
              </div>
            )}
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

export default RepairsTab;
