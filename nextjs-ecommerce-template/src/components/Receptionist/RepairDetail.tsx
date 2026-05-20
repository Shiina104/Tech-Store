"use client";
import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  fetchRepairTicketById,
  updateRepairPaymentStatus,
  cancelRepairTicket,
  RepairTicket,
  WorkLog,
} from "@/services/repair.api";
import { fetchInvoiceByRepair, Invoice } from "@/services/invoice.api";
import { getStoredUser } from "@/services/auth.api";

// ─── Label maps ───────────────────────────────────────────────────────────────

const REPAIR_STATUS: Record<string, string> = {
  reception: "Tiếp nhận",
  repairing: "Đang sửa chữa",
  repaired: "Đã sửa xong — Chờ bàn giao",
  completed: "Hoàn thành",
  cancelled: "Đã hủy",
};
const REPAIR_STATUS_CLASS: Record<string, string> = {
  reception: "text-blue bg-blue/10",
  repairing: "text-yellow-700 bg-yellow-50",
  repaired: "text-green-700 bg-green-100",
  completed: "text-green-700 bg-green-50",
  cancelled: "text-gray-500 bg-gray-100",
};
const PAYMENT_STATUS: Record<string, string> = {
  unpaid: "Chưa thanh toán",
  paid: "Đã thanh toán",
  cancelled: "Đã hủy",
};

function fmt(n: string | number | null | undefined) {
  if (n === null || n === undefined || n === "") return "—";
  return Number(n).toLocaleString("vi-VN");
}
function fmtDate(s: string) {
  return new Date(s).toLocaleString("vi-VN");
}

// ─── Invoice Receipt ──────────────────────────────────────────────────────────

const InvoiceReceipt = ({ invoice }: { invoice: Invoice }) => (
  <div className="bg-green-light-6 border border-green/30 rounded-xl p-5">
    <div className="flex items-center gap-2 mb-4">
      <span className="text-green text-xl">✓</span>
      <h3 className="font-semibold text-dark text-lg">Thanh toán thành công</h3>
    </div>
    <div className="bg-white rounded-lg p-4 space-y-2 text-sm">
      <div className="flex justify-between text-dark-5">
        <span>Mã hóa đơn</span>
        <span className="font-medium text-dark">#{invoice.id}</span>
      </div>
      <div className="flex justify-between text-dark-5">
        <span>Thời gian</span>
        <span className="text-dark">{new Date(invoice.created_at).toLocaleString("vi-VN")}</span>
      </div>
      {invoice.staff_name && (
        <div className="flex justify-between text-dark-5">
          <span>Thu ngân</span>
          <span className="text-dark">{invoice.staff_name}</span>
        </div>
      )}
      <div className="border-t border-gray-3 my-2" />
      <div className="flex justify-between font-medium text-dark">
        <span>Tổng tiền dịch vụ</span>
        <span>{fmt(invoice.total_amount)}đ</span>
      </div>
      <div className="flex justify-between text-dark-5">
        <span>Khách trả</span>
        <span className="text-dark">{fmt(invoice.amount_paid)}đ</span>
      </div>
      <div className="flex justify-between text-dark-5">
        <span>Tiền thối lại</span>
        <span className="text-dark font-medium">{fmt(invoice.change_amount)}đ</span>
      </div>
      <div className="border-t border-gray-3 my-2" />
      <div className="flex justify-between text-dark-5">
        <span>Chi phí vật tư</span>
        <span>{fmt(invoice.cost_amount)}đ</span>
      </div>
      <div className="flex justify-between text-dark-5">
        <span>Lợi nhuận</span>
        <span className={Number(invoice.profit) >= 0 ? "text-green font-medium" : "text-red font-medium"}>
          {fmt(invoice.profit)}đ
        </span>
      </div>
    </div>
  </div>
);

// ─── Payment Modal ────────────────────────────────────────────────────────────

const PaymentModal = ({
  ticket,
  onClose,
  onPaid,
}: {
  ticket: RepairTicket;
  onClose: () => void;
  onPaid: () => void;
}) => {
  const total = Number(ticket.actual_cost ?? ticket.estimated_cost ?? 0);
  const [amountPaid, setAmountPaid] = useState(String(total));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const change = Math.max(0, Number(amountPaid) - total);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const paid = Number(amountPaid);
    if (isNaN(paid) || paid < total) {
      setError(`Số tiền phải ≥ ${total.toLocaleString("vi-VN")}đ`);
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      await updateRepairPaymentStatus(ticket.id, "paid", paid);
      onPaid();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { error?: string } } };
      setError(e?.response?.data?.error ?? "Xác nhận thanh toán thất bại");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-xl shadow-2 w-full max-w-sm">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-3">
          <h3 className="font-semibold text-dark text-lg">Xác nhận thanh toán</h3>
          <button onClick={onClose} className="text-dark-5 hover:text-dark text-xl">✕</button>
        </div>
        <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4">
          {error && <p className="text-red text-sm">{error}</p>}

          <div className="bg-gray-1 rounded-lg p-4 text-sm space-y-1">
            <div className="flex justify-between">
              <span className="text-dark-5">Phiếu sửa chữa</span>
              <span className="font-medium text-dark">#{ticket.id}</span>
            </div>
            <div className="flex justify-between font-semibold text-dark">
              <span>Chi phí thực tế</span>
              <span>{fmt(ticket.actual_cost ?? ticket.estimated_cost)}đ</span>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-dark mb-1">Khách trả (VNĐ)</label>
            <input
              type="text"
              inputMode="numeric"
              value={amountPaid}
              onChange={(e) => {
                const raw = e.target.value.replace(/[^0-9]/g, "");
                setAmountPaid(raw);
                setError("");
              }}
              className="w-full border border-gray-3 rounded-[5px] px-3 py-2.5 text-sm focus:outline-none focus:border-blue"
              autoFocus
            />
          </div>

          <div className="flex justify-between text-sm bg-blue/5 border border-blue/20 rounded-lg px-4 py-3">
            <span className="text-dark-5">Tiền thối lại</span>
            <span className="font-semibold text-blue">{change.toLocaleString("vi-VN")}đ</span>
          </div>

          <div className="flex gap-3 pt-1">
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 py-2.5 bg-blue text-white rounded-[5px] font-medium hover:bg-blue-dark disabled:opacity-60"
            >
              {submitting ? "Đang xử lý..." : "✓ Xác nhận thu tiền"}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 border border-gray-3 text-dark rounded-[5px] hover:bg-gray-2"
            >
              Hủy
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ─── Work Log read-only view ──────────────────────────────────────────────────

const WorkLogSection = ({ log }: { log: WorkLog }) => (
  <div className="border border-gray-3 rounded-lg p-4">
    <p className="text-sm font-medium text-dark mb-0.5">KTV: {log.technician_name}</p>
    <p className="text-xs text-dark-5 mb-3">
      Bắt đầu: {fmtDate(log.start_date)}
      {log.end_date ? ` — Kết thúc: ${fmtDate(log.end_date)}` : ""}
      {log.duration ? ` (${log.duration})` : ""}
    </p>
    {log.steps.length > 0 && (
      <div className="space-y-2">
        {log.steps.map((step) => (
          <div key={step.id} className="bg-gray-1 rounded-md p-3">
            <p className="text-sm text-dark">{step.step_description}</p>
            {step.device_status && <p className="text-xs text-dark-5 mt-0.5">Trạng thái thiết bị: {step.device_status}</p>}
            {step.uses.length > 0 && (
              <div className="mt-2 space-y-1">
                {step.uses.map((u) => (
                  <div key={u.id} className="flex justify-between text-xs text-dark-5">
                    <span>{u.product_name} × {u.quantity}</span>
                    <span>{fmt(u.total)}đ</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    )}
  </div>
);

// ─── Main Component ───────────────────────────────────────────────────────────

const ReceptionistRepairDetail = ({ repairId }: { repairId: number }) => {
  const router = useRouter();
  const [ticket, setTicket] = useState<RepairTicket | null>(null);
  const [loading, setLoading] = useState(true);
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState("");

  const load = useCallback(async () => {
    try {
      const data = await fetchRepairTicketById(repairId);
      setTicket(data);
      if (data.payment_status === "paid") {
        const inv = await fetchInvoiceByRepair(repairId);
        setInvoice(inv);
      }
    } catch {
      // handled by null ticket
    } finally {
      setLoading(false);
    }
  }, [repairId]);

  useEffect(() => {
    const u = getStoredUser();
    if (!u || !["receptionist", "branch_manager", "admin"].includes(u.role)) {
      router.replace("/");
      return;
    }
    load();
  }, [router, load]);

  const handlePaid = async () => {
    await load();
  };

  const handleCancel = async () => {
    if (!ticket) return;
    if (!confirm(`Hủy phiếu sửa chữa #${ticket.id}?\nHành động này không thể hoàn tác.`)) return;
    setCancelling(true);
    setCancelError("");
    try {
      await cancelRepairTicket(ticket.id);
      await load();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { error?: string; detail?: string } } };
      setCancelError(e?.response?.data?.error ?? e?.response?.data?.detail ?? "Hủy phiếu thất bại");
    } finally {
      setCancelling(false);
    }
  };

  if (loading) {
    return <div className="py-24 text-center text-dark-5">Đang tải...</div>;
  }
  if (!ticket) {
    return <div className="py-24 text-center text-red">Không tìm thấy phiếu sửa chữa.</div>;
  }

  const canPay =
    ticket.payment_status === "unpaid" &&
    (ticket.repair_status === "completed" || ticket.repair_status === "repaired");
  const canCancel = ticket.repair_status === "reception";

  return (
    <section className="py-10 bg-gray-2 min-h-screen">
      <div className="max-w-[900px] mx-auto px-4 sm:px-8">
        <button
          onClick={() => router.back()}
          className="text-sm text-blue hover:underline mb-6 flex items-center gap-1"
        >
          ← Quay lại
        </button>

        {/* Header */}
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-dark">Phiếu sửa chữa #{ticket.id}</h1>
            <p className="text-xs text-dark-5 mt-1">
              Tạo lúc: {fmtDate(ticket.created_at)}
            </p>
          </div>
          <div className="text-right space-y-1.5">
            <span className={`inline-block text-sm px-3 py-1 rounded-full font-medium ${REPAIR_STATUS_CLASS[ticket.repair_status] ?? "text-dark bg-gray-2"}`}>
              {REPAIR_STATUS[ticket.repair_status] ?? ticket.repair_status}
            </span>
            <div>
              <span className={`inline-block text-xs px-2 py-0.5 rounded-full ${ticket.payment_status === "paid" ? "text-green-600 bg-green-50" : "text-orange-600 bg-orange-50"}`}>
                {PAYMENT_STATUS[ticket.payment_status] ?? ticket.payment_status}
              </span>
            </div>
          </div>
        </div>

        <div className="grid lg:grid-cols-5 gap-5">
          {/* LEFT col */}
          <div className="lg:col-span-3 space-y-5">
            {/* Customer info */}
            <div className="bg-white rounded-xl border border-gray-3 p-5">
              <h2 className="font-semibold text-sm uppercase text-dark-5 mb-3">Khách hàng</h2>
              <p className="font-medium text-dark">{ticket.customer_display_name}</p>
              {ticket.customer_phone && <p className="text-sm text-dark-5">{ticket.customer_phone}</p>}
              {ticket.customer_username && <p className="text-xs text-dark-5">@{ticket.customer_username}</p>}
            </div>

            {/* Device & issue */}
            <div className="bg-white rounded-xl border border-gray-3 p-5">
              <h2 className="font-semibold text-sm uppercase text-dark-5 mb-3">Thông tin thiết bị</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <div className="sm:col-span-2">
                  <p className="text-dark-5 text-xs mb-0.5">Thiết bị</p>
                  <p className="text-dark font-medium">{ticket.product_name ?? ticket.product_description ?? "—"}</p>
                </div>
                {ticket.issue_description && (
                  <div className="sm:col-span-2">
                    <p className="text-dark-5 text-xs mb-0.5">Mô tả lỗi</p>
                    <p className="text-dark">{ticket.issue_description}</p>
                  </div>
                )}
                <div>
                  <p className="text-dark-5 text-xs mb-0.5">Chi phí ước tính</p>
                  <p className="text-dark">{fmt(ticket.estimated_cost)}đ</p>
                </div>
                <div>
                  <p className="text-dark-5 text-xs mb-0.5">Chi phí thực tế</p>
                  <p className="text-dark font-semibold">{fmt(ticket.actual_cost)}đ</p>
                </div>
                {ticket.branch_name && (
                  <div>
                    <p className="text-dark-5 text-xs mb-0.5">Chi nhánh</p>
                    <p className="text-dark">{ticket.branch_name}</p>
                  </div>
                )}
                {ticket.technician_name && (
                  <div>
                    <p className="text-dark-5 text-xs mb-0.5">Kỹ thuật viên</p>
                    <p className="text-dark">{ticket.technician_name}</p>
                  </div>
                )}
                {ticket.receptionist_name && (
                  <div>
                    <p className="text-dark-5 text-xs mb-0.5">Lễ tân tiếp nhận</p>
                    <p className="text-dark">{ticket.receptionist_name}</p>
                  </div>
                )}
              </div>
            </div>

            {/* Work logs (read-only) */}
            {ticket.work_logs.length > 0 && (
              <div className="bg-white rounded-xl border border-gray-3 p-5">
                <h2 className="font-semibold text-sm uppercase text-dark-5 mb-3">
                  Nhật ký sửa chữa ({ticket.work_logs.length})
                </h2>
                <div className="space-y-3">
                  {ticket.work_logs.map((log) => (
                    <WorkLogSection key={log.id} log={log} />
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* RIGHT col */}
          <div className="lg:col-span-2 space-y-5">
            {/* Cancel ticket — only when still at reception stage */}
            {canCancel && (
              <div className="bg-white rounded-xl border border-red/30 p-5">
                <h2 className="font-semibold text-sm uppercase text-dark-5 mb-2">Hủy phiếu</h2>
                <p className="text-xs text-dark-5 mb-3">Chỉ hủy được khi phiếu chưa giao cho kỹ thuật viên.</p>
                {cancelError && <p className="text-xs text-red mb-2">{cancelError}</p>}
                <button
                  onClick={handleCancel}
                  disabled={cancelling}
                  className="w-full py-2.5 border border-red text-red rounded-[5px] text-sm font-medium hover:bg-red/5 disabled:opacity-60 transition-colors"
                >
                  {cancelling ? "Đang hủy..." : "✕ Hủy phiếu sửa chữa"}
                </button>
              </div>
            )}
            {/* Payment action */}
            {ticket.repair_status === "repaired" && ticket.payment_status === "unpaid" && (
              <div className="bg-green/10 rounded-xl border border-green/30 p-4 text-green text-sm font-medium">
                ✓ Thiết bị đã sửa xong. Thu tiền xong, phiếu sẽ tự động chuyển sang hoàn thành.
              </div>
            )}
            {canPay && (
              <div className="bg-white rounded-xl border border-gray-3 p-5">
                <h2 className="font-semibold text-sm uppercase text-dark-5 mb-3">Thanh toán</h2>
                <p className="text-sm text-dark-5 mb-1">Phiếu đã hoàn thành sửa chữa</p>
                <p className="text-sm mb-4">
                  Chi phí thực tế:{" "}
                  <span className="text-dark font-semibold">
                    {fmt(ticket.actual_cost ?? ticket.estimated_cost)}đ
                  </span>
                </p>
                <Link
                  href={`/receptionist/repair/${ticket.id}/payment`}
                  className="block w-full py-3 bg-blue text-white rounded-[5px] font-medium hover:bg-blue-dark ease-out duration-200 text-center"
                >
                  💳 Thu tiền & Xuất hóa đơn
                </Link>
              </div>
            )}

            {/* Invoice receipt (after payment) */}
            {invoice && <InvoiceReceipt invoice={invoice} />}

            {/* Status summary */}
            {!canPay && ticket.payment_status !== "paid" && (
              <div className="bg-white rounded-xl border border-gray-3 p-5 text-sm text-dark-5">
                {ticket.repair_status !== "completed"
                  ? "Chưa thể thanh toán — phiếu chưa hoàn thành sửa chữa."
                  : "Phiếu đã được xử lý."}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

export default ReceptionistRepairDetail;
