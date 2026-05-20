"use client";
import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getOrderDetail, confirmOrderPayment, Order } from "@/services/order.api";
import { getStoredUser } from "@/services/auth.api";

function fmt(n: string | number) {
  return Number(n).toLocaleString("vi-VN");
}

const SalerPaymentPage = ({ orderId }: { orderId: number }) => {
  const router = useRouter();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [amountPaid, setAmountPaid] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const data = await getOrderDetail(orderId);
      if (data.payment_status === "paid") {
        // Already paid — go back to detail
        router.replace(`/saler/order/${orderId}`);
        return;
      }
      setOrder(data);
      setAmountPaid(String(Number(data.total_amount)));
    } catch {
      setOrder(null);
    } finally {
      setLoading(false);
    }
  }, [orderId, router]);

  useEffect(() => {
    const u = getStoredUser();
    if (!u || !["saler", "branch_manager", "admin"].includes(u.role)) {
      router.replace("/");
      return;
    }
    load();
  }, [router, load]);

  const total = order ? Number(order.total_amount) : 0;
  const parsed = Number(amountPaid);
  const change = isNaN(parsed) ? 0 : Math.max(0, parsed - total);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isNaN(parsed) || parsed < total) {
      setError(`Số tiền phải ≥ ${total.toLocaleString("vi-VN")}đ`);
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      await confirmOrderPayment(orderId, parsed);
      router.push(`/saler/order/${orderId}`);
    } catch (err: unknown) {
      const e = err as { response?: { data?: { error?: string } } };
      setError(e?.response?.data?.error ?? "Xác nhận thanh toán thất bại");
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="py-24 text-center text-dark-5">Đang tải...</div>;
  }
  if (!order) {
    return <div className="py-24 text-center text-red">Không tìm thấy đơn hàng.</div>;
  }

  return (
    <section className="py-10 bg-gray-2 min-h-screen">
      <div className="max-w-[520px] mx-auto px-4 sm:px-8">
        {/* Back */}
        <button
          onClick={() => router.push(`/saler/order/${orderId}`)}
          className="text-sm text-blue hover:underline mb-6 flex items-center gap-1"
        >
          ← Quay lại đơn hàng #{orderId}
        </button>

        <div className="bg-white rounded-xl shadow-1 overflow-hidden">
          {/* Header */}
          <div className="px-6 py-4 border-b border-gray-3">
            <h1 className="font-semibold text-dark text-xl">Xác nhận thanh toán</h1>
            <p className="text-sm text-dark-5 mt-0.5">Đơn hàng #{order.id}</p>
          </div>

          <form onSubmit={handleSubmit} className="px-6 py-6 space-y-5">
            {/* Order summary */}
            <div className="bg-gray-1 rounded-lg p-4 text-sm space-y-2">
              <div className="flex justify-between">
                <span className="text-dark-5">Khách hàng</span>
                <span className="font-medium text-dark">{order.customer_display_name}</span>
              </div>
              {order.customer_phone && (
                <div className="flex justify-between">
                  <span className="text-dark-5">Điện thoại</span>
                  <span className="text-dark">{order.customer_phone}</span>
                </div>
              )}
              <div className="border-t border-gray-3 pt-2 mt-1 flex justify-between font-semibold text-dark">
                <span>Tổng tiền hàng</span>
                <span>{fmt(order.total_amount)}đ</span>
              </div>
            </div>

            {/* Items summary */}
            <div className="space-y-1.5">
              {order.items.map((item) => (
                <div key={item.id} className="flex justify-between text-sm">
                  <span className="text-dark-5">{item.product_name} × {item.quantity}</span>
                  <span className="text-dark">{fmt(item.subtotal)}đ</span>
                </div>
              ))}
            </div>

            {/* Amount input */}
            <div>
              <label className="block text-sm font-medium text-dark mb-1.5">
                Khách trả (VNĐ)
              </label>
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
              {error && <p className="text-red text-xs mt-1.5">{error}</p>}
            </div>

            {/* Change */}
            <div className="flex justify-between bg-blue/5 border border-blue/20 rounded-lg px-4 py-3 text-sm">
              <span className="text-dark-5">Tiền thối lại</span>
              <span className="font-semibold text-blue">{change.toLocaleString("vi-VN")}đ</span>
            </div>

            {/* Actions */}
            <div className="flex gap-3 pt-1 pb-1">
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 py-3 bg-blue text-white rounded-[5px] font-medium hover:bg-blue-dark disabled:opacity-60 ease-out duration-200 text-sm"
              >
                {submitting ? "Đang xử lý..." : "✓ Xác nhận thu tiền & Xuất hóa đơn"}
              </button>
              <button
                type="button"
                onClick={() => router.push(`/saler/order/${orderId}`)}
                className="px-5 py-3 border border-gray-3 text-dark rounded-[5px] hover:bg-gray-2 ease-out duration-200 text-sm"
              >
                Hủy
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
};

export default SalerPaymentPage;
