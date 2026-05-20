"use client";
import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  fetchRepairTicketById,
  updateRepairPaymentStatus,
  RepairTicket,
} from "@/services/repair.api";
import { fetchInvoiceByRepair, Invoice } from "@/services/invoice.api";
import { getStoredUser } from "@/services/auth.api";

function fmt(n: string | number | null | undefined) {
  if (n === null || n === undefined || n === "") return "—";
  return Number(n).toLocaleString("vi-VN");
}

// ─── Invoice Receipt ──────────────────────────────────────────────────────────

const InvoiceReceipt = ({ invoice, repairId }: { invoice: Invoice; repairId: number }) => {
  const router = useRouter();
  return (
    <div className="bg-white rounded-xl border border-gray-3 p-6">
      <div className="flex items-center gap-3 mb-5">
        <span className="text-green text-2xl">✓</span>
        <h2 className="font-bold text-dark text-xl">Thanh toán thành công</h2>
      </div>

      <div className="bg-green-light-6 border border-green/30 rounded-xl p-5 space-y-2 text-sm mb-6">
        <div className="flex justify-between text-dark-5">
          <span>Mã hóa đơn</span>
          <span className="font-medium text-dark">#{invoice.id}</span>
        </div>
        <div className="flex justify-between text-dark-5">
          <span>Phiếu sửa</span>
          <span className="text-dark">#{repairId}</span>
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
        <div className="border-t border-green/20 my-1" />
        <div className="flex justify-between font-semibold text-dark">
          <span>Tổng tiền dịch vụ</span>
          <span>{fmt(invoice.total_amount)}đ</span>
        </div>
        <div className="flex justify-between text-dark-5">
          <span>Khách trả</span>
          <span className="text-dark">{fmt(invoice.amount_paid)}đ</span>
        </div>
        <div className="flex justify-between text-dark-5">
          <span>Tiền thối lại</span>
          <span className="font-semibold text-dark">{fmt(invoice.change_amount)}đ</span>
        </div>
        <div className="border-t border-green/20 my-1" />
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

      <button
        onClick={() => router.push(`/receptionist/repair/${repairId}`)}
        className="w-full py-3 border border-gray-3 text-dark rounded-[5px] hover:bg-gray-1 font-medium"
      >
        ← Quay lại phiếu sửa
      </button>
    </div>
  );
};

// ─── Payment Form ─────────────────────────────────────────────────────────────

const PaymentForm = ({
  ticket,
  onPaid,
}: {
  ticket: RepairTicket;
  onPaid: () => void;
}) => {
  const router = useRouter();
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
    <div className="bg-white rounded-xl border border-gray-3 p-6">
      <h2 className="font-bold text-dark text-xl mb-6">Xác nhận thanh toán</h2>

      {/* Summary */}
      <div className="bg-gray-1 rounded-xl p-4 mb-6 text-sm space-y-2">
        <div className="flex justify-between text-dark-5">
          <span>Phiếu sửa chữa</span>
          <span className="font-medium text-dark">#{ticket.id}</span>
        </div>
        <div className="flex justify-between text-dark-5">
          <span>Khách hàng</span>
          <span className="text-dark">{ticket.customer_display_name}</span>
        </div>
        {ticket.product_name && (
          <div className="flex justify-between text-dark-5">
            <span>Thiết bị</span>
            <span className="text-dark">{ticket.product_name}</span>
          </div>
        )}
        <div className="border-t border-gray-3 pt-2 flex justify-between font-semibold text-dark text-base">
          <span>Chi phí thực tế</span>
          <span>{fmt(ticket.actual_cost ?? ticket.estimated_cost)}đ</span>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <p className="text-red text-sm bg-red-light-6 border border-red/20 rounded-lg px-4 py-2">
            {error}
          </p>
        )}

        <div>
          <label className="block text-sm font-medium text-dark mb-1.5">Khách trả (VNĐ)</label>
          <input
            type="text"
            inputMode="numeric"
            value={amountPaid}
            onChange={(e) => {
              const raw = e.target.value.replace(/[^0-9]/g, "");
              setAmountPaid(raw);
              setError("");
            }}
            className="w-full border border-gray-3 rounded-[5px] px-3 py-3 text-base focus:outline-none focus:border-blue"
            autoFocus
          />
        </div>

        <div className="flex justify-between text-sm bg-blue/5 border border-blue/20 rounded-lg px-4 py-3">
          <span className="text-dark-5">Tiền thối lại</span>
          <span className="font-semibold text-blue text-base">{change.toLocaleString("vi-VN")}đ</span>
        </div>

        <div className="flex gap-3 pt-2">
          <button
            type="button"
            onClick={() => router.back()}
            className="flex-1 py-3 border border-gray-3 text-dark rounded-[5px] hover:bg-gray-1 font-medium"
          >
            Hủy
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="flex-2 flex-1 py-3 bg-blue text-white rounded-[5px] font-semibold hover:bg-blue-dark disabled:opacity-60"
          >
            {submitting ? "Đang xử lý..." : "✓ Xác nhận thu tiền"}
          </button>
        </div>
      </form>
    </div>
  );
};

// ─── Main Component ───────────────────────────────────────────────────────────

const RepairPayment = ({ repairId }: { repairId: number }) => {
  const router = useRouter();
  const [ticket, setTicket] = useState<RepairTicket | null>(null);
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [loading, setLoading] = useState(true);
  const [paid, setPaid] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await fetchRepairTicketById(repairId);
      setTicket(data);
      if (data.payment_status === "paid") {
        setPaid(true);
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
    setPaid(true);
    const inv = await fetchInvoiceByRepair(repairId);
    setInvoice(inv);
  };

  if (loading) {
    return <div className="py-24 text-center text-dark-5">Đang tải...</div>;
  }
  if (!ticket) {
    return <div className="py-24 text-center text-red">Không tìm thấy phiếu sửa chữa.</div>;
  }

  // Guard: only repaired + unpaid can be paid
  if (!paid && !(ticket.repair_status === "repaired" && ticket.payment_status === "unpaid")) {
    return (
      <section className="py-10 bg-gray-2 min-h-screen">
        <div className="max-w-[480px] mx-auto px-4">
          <button onClick={() => router.back()} className="text-sm text-blue hover:underline mb-6 flex items-center gap-1">
            ← Quay lại
          </button>
          <div className="bg-white rounded-xl border border-gray-3 p-6 text-center text-dark-5">
            {ticket.payment_status === "paid"
              ? "Phiếu này đã được thanh toán."
              : "Phiếu chưa hoàn thành sửa chữa, chưa thể thanh toán."}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="py-10 bg-gray-2 min-h-screen">
      <div className="max-w-[480px] mx-auto px-4">
        <button
          onClick={() => router.back()}
          className="text-sm text-blue hover:underline mb-6 flex items-center gap-1"
        >
          ← Quay lại
        </button>

        {paid && invoice ? (
          <InvoiceReceipt invoice={invoice} repairId={repairId} />
        ) : (
          <PaymentForm ticket={ticket} onPaid={handlePaid} />
        )}
      </div>
    </section>
  );
};

export default RepairPayment;
