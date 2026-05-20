"use client";
import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { getStoredUser } from "@/services/auth.api";
import { fetchRepairTickets, RepairTicket, WorkLog } from "@/services/repair.api";

const REPAIR_STATUS_LABELS: Record<string, string> = {
  reception: "Đã tiếp nhận",
  repairing: "Đang sửa chữa",
  completed: "Hoàn thành",
  cancelled: "Đã huỷ",
};

const REPAIR_STATUS_CLASS: Record<string, string> = {
  reception: "text-blue-600 bg-blue-50",
  repairing: "text-yellow-600 bg-yellow-50",
  completed: "text-green-600 bg-green-50",
  cancelled: "text-gray-500 bg-gray-100",
};

const PAYMENT_LABELS: Record<string, string> = {
  unpaid: "Chưa thanh toán",
  paid: "Đã thanh toán",
  cancelled: "Đã huỷ",
};

const PAYMENT_CLASS: Record<string, string> = {
  unpaid: "text-orange-600 bg-orange-50",
  paid: "text-green-600 bg-green-50",
  cancelled: "text-gray-500 bg-gray-100",
};

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function fmtCost(val: string | null) {
  if (!val) return null;
  return Number(val).toLocaleString("vi-VN") + " VND";
}

const CustomerRepairPage = () => {
  const router = useRouter();
  const [tickets, setTickets] = useState<RepairTicket[]>([]);
  const [loading, setLoading] = useState(false);
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchRepairTickets({ mode: "mine" });
      setTickets(data);
    } catch {
      setTickets([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const u = getStoredUser();
    if (!u || u.role !== "customer") {
      router.replace("/");
      return;
    }
    load();
  }, [router, load]);

  const active = tickets.filter(
    (t) => t.repair_status === "reception" || t.repair_status === "repairing"
  );
  const done = tickets.filter(
    (t) => t.repair_status === "completed" || t.repair_status === "cancelled"
  );

  const toggle = (id: number) =>
    setExpandedId((prev) => (prev === id ? null : id));

  return (
    <section className="py-12 bg-gray-2 min-h-screen">
      <div className="max-w-[900px] mx-auto px-4 sm:px-8">
        <h1 className="text-2xl font-bold text-dark mb-8">Phiếu sửa chữa của tôi</h1>

        {loading && (
          <p className="text-gray-400 text-sm mb-4">Đang tải phiếu sửa...</p>
        )}

        {/* Active tickets */}
        <div className="mb-8">
          <h2 className="text-lg font-semibold text-dark mb-3 flex items-center gap-2">
            <span className="inline-block w-2.5 h-2.5 rounded-full bg-blue-500"></span>
            Đang xử lý ({active.length})
          </h2>
          {active.length === 0 && !loading && (
            <div className="bg-white rounded-xl border border-gray-3 p-8 text-center text-gray-400 text-sm">
              Không có phiếu sửa nào đang xử lý
            </div>
          )}
          <div className="grid gap-3">
            {active.map((t) => (
              <RepairCard
                key={t.id}
                ticket={t}
                expanded={expandedId === t.id}
                onToggle={() => toggle(t.id)}
              />
            ))}
          </div>
        </div>

        {/* Done tickets */}
        {done.length > 0 && (
          <div>
            <h2 className="text-lg font-semibold text-dark mb-3 flex items-center gap-2">
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-gray-400"></span>
              Đã kết thúc ({done.length})
            </h2>
            <div className="grid gap-3 opacity-80">
              {done.map((t) => (
                <RepairCard
                  key={t.id}
                  ticket={t}
                  expanded={expandedId === t.id}
                  onToggle={() => toggle(t.id)}
                />
              ))}
            </div>
          </div>
        )}

        {tickets.length === 0 && !loading && (
          <div className="bg-white rounded-xl border border-gray-3 p-12 text-center text-gray-400 text-sm">
            Bạn chưa có phiếu sửa chữa nào
          </div>
        )}
      </div>
    </section>
  );
};

const RepairCard = ({
  ticket: t,
  expanded,
  onToggle,
}: {
  ticket: RepairTicket;
  expanded: boolean;
  onToggle: () => void;
}) => {
  return (
    <div className="bg-white rounded-xl border border-gray-3 overflow-hidden">
      {/* Card header */}
      <button
        onClick={onToggle}
        className="w-full text-left p-5 flex items-start justify-between gap-4 hover:bg-gray-50 transition-colors"
      >
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 flex-wrap mb-2">
            <span className="text-sm font-bold text-dark">
              Phiếu #{t.id}
            </span>
            <span
              className={`inline-block px-3 py-0.5 rounded-full text-xs font-medium ${REPAIR_STATUS_CLASS[t.repair_status] ?? "text-gray-500 bg-gray-100"}`}
            >
              {REPAIR_STATUS_LABELS[t.repair_status] ?? t.repair_status}
            </span>
            <span
              className={`inline-block px-3 py-0.5 rounded-full text-xs font-medium ${PAYMENT_CLASS[t.payment_status] ?? "text-gray-500 bg-gray-100"}`}
            >
              {PAYMENT_LABELS[t.payment_status] ?? t.payment_status}
            </span>
          </div>

          <p className="font-medium text-dark mb-1 truncate">
            {t.product_name ?? t.product_description ?? "Sản phẩm không xác định"}
          </p>

          <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-gray-500">
            <span>Ngày tiếp nhận: {fmtDate(t.created_at)}</span>
            {t.branch_name && <span>Chi nhánh: {t.branch_name}</span>}
            {t.technician_name && (
              <span>Kỹ thuật viên: {t.technician_name}</span>
            )}
          </div>
        </div>

        <div className="flex-shrink-0 text-right">
          {t.actual_cost ? (
            <p className="text-sm font-semibold text-dark">
              {fmtCost(t.actual_cost)}
            </p>
          ) : t.estimated_cost ? (
            <p className="text-sm text-gray-500">
              ~{fmtCost(t.estimated_cost)}
            </p>
          ) : null}
          <span className="text-gray-400 text-xs mt-1 block">
            {expanded ? "▲ Thu gọn" : "▼ Chi tiết"}
          </span>
        </div>
      </button>

      {/* Expanded detail */}
      {expanded && (
        <div className="border-t border-gray-3 px-5 py-4 bg-gray-50">
          {/* Issue & description */}
          {(t.issue_description || t.product_description) && (
            <div className="mb-4 grid gap-2">
              {t.product_description && (
                <div>
                  <p className="text-xs text-gray-400 uppercase tracking-wide mb-0.5">
                    Mô tả thiết bị
                  </p>
                  <p className="text-sm text-dark">{t.product_description}</p>
                </div>
              )}
              {t.issue_description && (
                <div>
                  <p className="text-xs text-gray-400 uppercase tracking-wide mb-0.5">
                    Mô tả sự cố
                  </p>
                  <p className="text-sm text-dark">{t.issue_description}</p>
                </div>
              )}
            </div>
          )}

          {/* Cost summary */}
          <div className="flex flex-wrap gap-6 mb-4 text-sm">
            {t.estimated_cost && (
              <div>
                <p className="text-xs text-gray-400 mb-0.5">Chi phí dự kiến</p>
                <p className="font-medium text-dark">
                  {fmtCost(t.estimated_cost)}
                </p>
              </div>
            )}
            {t.actual_cost && (
              <div>
                <p className="text-xs text-gray-400 mb-0.5">Chi phí thực tế</p>
                <p className="font-medium text-dark">
                  {fmtCost(t.actual_cost)}
                </p>
              </div>
            )}
          </div>

          {/* Work logs */}
          {t.work_logs && t.work_logs.length > 0 && (
            <div>
              <p className="text-xs text-gray-400 uppercase tracking-wide mb-2">
                Nhật ký sửa chữa
              </p>
              <div className="space-y-3">
                {t.work_logs.map((log) => (
                  <WorkLogItem key={log.id} log={log} />
                ))}
              </div>
            </div>
          )}

          {(!t.work_logs || t.work_logs.length === 0) && (
            <p className="text-xs text-gray-400 italic">
              Chưa có nhật ký sửa chữa
            </p>
          )}
        </div>
      )}
    </div>
  );
};

const WorkLogItem = ({ log }: { log: WorkLog }) => {
  return (
    <div className="bg-white rounded-lg border border-gray-3 px-4 py-3">
      <div className="flex items-center justify-between mb-2">
        <p className="text-sm font-medium text-dark">
          KTV: {log.technician_name}
        </p>
        <div className="text-xs text-gray-400">
          {fmtDate(log.start_date)}
          {log.duration && (
            <span className="ml-2">· {log.duration}</span>
          )}
        </div>
      </div>
      {log.steps && log.steps.length > 0 && (
        <ul className="space-y-1.5 mt-2">
          {log.steps.map((step) => (
            <li key={step.id} className="text-sm text-gray-600 flex gap-2">
              <span className="mt-1 flex-shrink-0 w-1.5 h-1.5 rounded-full bg-blue-400 inline-block"></span>
              <span>
                {step.step_description}
                {step.device_status && (
                  <span className="text-xs text-gray-400 ml-1">
                    · {step.device_status}
                  </span>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default CustomerRepairPage;
