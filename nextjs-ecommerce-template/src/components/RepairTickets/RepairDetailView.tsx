"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { fetchRepairTicketById, RepairTicket, WorkLog } from "@/services/repair.api";
import { getStoredUser } from "@/services/auth.api";

const REPAIR_STATUS_LABELS: Record<string, string> = {
  reception: "Đã tiếp nhận",
  repairing: "Đang sửa chữa",
  completed: "Hoàn thành",
  cancelled: "Đã huỷ",
};

const REPAIR_STATUS_CLASS: Record<string, string> = {
  reception: "text-blue bg-blue/10",
  repairing: "text-yellow bg-yellow-light-4",
  completed: "text-green bg-green-light-6",
  cancelled: "text-dark-5 bg-gray-2",
};

const PAYMENT_LABELS: Record<string, string> = {
  unpaid: "Chưa thanh toán",
  paid: "Đã thanh toán",
  cancelled: "Đã huỷ",
};

function fmtDate(iso: string) {
  return new Date(iso).toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function fmtCost(val: string | null) {
  if (!val) return "—";
  return Number(val).toLocaleString("vi-VN") + " VND";
}

interface Props {
  ticketId: number;
}

const RepairDetailView = ({ ticketId }: Props) => {
  const router = useRouter();
  const [ticket, setTicket] = useState<RepairTicket | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const user = getStoredUser();
    if (!user) {
      router.push("/signin");
      return;
    }
    fetchRepairTicketById(ticketId)
      .then(setTicket)
      .catch(() => setError("Không tìm thấy phiếu sửa chữa."))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ticketId]);

  if (loading) {
    return <div className="py-20 text-center text-dark-5">Đang tải...</div>;
  }

  if (error || !ticket) {
    return (
      <div className="py-20 text-center">
        <p className="text-red mb-4">{error || "Không tìm thấy phiếu sửa chữa."}</p>
        <Link href="/my-account" className="text-blue underline">
          Quay lại tài khoản
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-[800px] mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h2 className="font-medium text-dark text-xl sm:text-2xl">
          Phiếu sửa #{ ticket.id}
        </h2>
        <Link href="/my-account" className="text-blue text-sm hover:underline">
          ← Quay lại tài khoản
        </Link>
      </div>

      {/* Status summary */}
      <div className="bg-white shadow-1 rounded-[10px] p-6 mb-6">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          <div>
            <p className="text-xs text-dark-5 mb-1">Trạng thái sửa chữa</p>
            <span
              className={`inline-block text-sm py-0.5 px-2.5 rounded-[30px] ${
                REPAIR_STATUS_CLASS[ticket.repair_status] || "text-dark bg-gray-2"
              }`}
            >
              {REPAIR_STATUS_LABELS[ticket.repair_status] || ticket.repair_status}
            </span>
          </div>
          <div>
            <p className="text-xs text-dark-5 mb-1">Thanh toán</p>
            <p className="text-sm text-dark font-medium">
              {PAYMENT_LABELS[ticket.payment_status] || ticket.payment_status}
            </p>
          </div>
          <div>
            <p className="text-xs text-dark-5 mb-1">Ngày tiếp nhận</p>
            <p className="text-sm text-dark">{fmtDate(ticket.created_at)}</p>
          </div>
          {ticket.branch_name && (
            <div>
              <p className="text-xs text-dark-5 mb-1">Chi nhánh</p>
              <p className="text-sm text-dark">{ticket.branch_name}</p>
            </div>
          )}
          {ticket.technician_name && (
            <div>
              <p className="text-xs text-dark-5 mb-1">Kỹ thuật viên</p>
              <p className="text-sm text-dark">{ticket.technician_name}</p>
            </div>
          )}
          {ticket.receptionist_name && (
            <div>
              <p className="text-xs text-dark-5 mb-1">Nhân viên tiếp nhận</p>
              <p className="text-sm text-dark">{ticket.receptionist_name}</p>
            </div>
          )}
        </div>
      </div>

      {/* Device & issue info */}
      <div className="bg-white shadow-1 rounded-[10px] p-6 mb-6">
        <h3 className="font-medium text-dark mb-4">Thông tin thiết bị</h3>
        <div className="grid gap-3">
          {ticket.product_name && (
            <div>
              <p className="text-xs text-dark-5 mb-0.5">Sản phẩm</p>
              <p className="text-sm text-dark">{ticket.product_name}</p>
            </div>
          )}
          {ticket.product_description && (
            <div>
              <p className="text-xs text-dark-5 mb-0.5">Mô tả thiết bị</p>
              <p className="text-sm text-dark">{ticket.product_description}</p>
            </div>
          )}
          {ticket.issue_description && (
            <div>
              <p className="text-xs text-dark-5 mb-0.5">Mô tả sự cố</p>
              <p className="text-sm text-dark">{ticket.issue_description}</p>
            </div>
          )}
        </div>
      </div>

      {/* Cost info */}
      <div className="bg-white shadow-1 rounded-[10px] p-6 mb-6">
        <h3 className="font-medium text-dark mb-4">Chi phí</h3>
        <div className="border-t border-gray-3">
          {ticket.estimated_cost && (
            <div className="flex items-center justify-between py-3 border-b border-gray-3">
              <p className="text-sm text-dark-5">Chi phí dự kiến</p>
              <p className="text-sm text-dark">{fmtCost(ticket.estimated_cost)}</p>
            </div>
          )}
          <div className="flex items-center justify-between py-3">
            <p className="font-medium text-dark">Chi phí thực tế</p>
            <p className="font-medium text-dark text-lg">
              {fmtCost(ticket.actual_cost)}
            </p>
          </div>
        </div>
      </div>

      {/* Work logs */}
      {ticket.work_logs && ticket.work_logs.length > 0 && (
        <div className="bg-white shadow-1 rounded-[10px] p-6 mb-6">
          <h3 className="font-medium text-dark mb-4">Nhật ký sửa chữa</h3>
          <div className="space-y-4">
            {ticket.work_logs.map((log) => (
              <WorkLogSection key={log.id} log={log} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

const WorkLogSection = ({ log }: { log: WorkLog }) => {
  function fmtDateShort(iso: string) {
    return new Date(iso).toLocaleString("vi-VN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  return (
    <div className="border border-gray-3 rounded-[10px] p-4">
      <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
        <p className="text-sm font-medium text-dark">
          KTV: {log.technician_name}
        </p>
        <div className="text-xs text-dark-5">
          {fmtDateShort(log.start_date)}
          {log.duration && <span className="ml-2">· Thời gian: {log.duration}</span>}
        </div>
      </div>
      {log.steps && log.steps.length > 0 ? (
        <ul className="space-y-2">
          {log.steps.map((step) => (
            <li key={step.id} className="flex gap-3 text-sm">
              <span className="mt-1.5 flex-shrink-0 w-1.5 h-1.5 rounded-full bg-blue inline-block"></span>
              <div>
                <p className="text-dark">{step.step_description}</p>
                {step.device_status && (
                  <p className="text-xs text-dark-5 mt-0.5">
                    Tình trạng: {step.device_status}
                  </p>
                )}
                {step.uses && step.uses.length > 0 && (
                  <div className="mt-1.5 ml-2 space-y-1">
                    {step.uses.map((u) => (
                      <p key={u.id} className="text-xs text-dark-5">
                        {u.product_name} × {u.quantity} ={" "}
                        {Number(u.total).toLocaleString("vi-VN")} VND
                      </p>
                    ))}
                  </div>
                )}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-xs text-dark-5 italic">Chưa có bước sửa chữa</p>
      )}
    </div>
  );
};

export default RepairDetailView;
