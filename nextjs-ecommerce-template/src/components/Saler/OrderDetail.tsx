"use client";
import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  getOrderDetail,
  updateOrder,
  Order,
  UpdateOrderPayload,
} from "@/services/order.api";
import { fetchInvoiceByOrder, Invoice } from "@/services/invoice.api";
import { getStoredUser } from "@/services/auth.api";

// ─── Label maps ───────────────────────────────────────────────────────────────

const STATUS_LABELS: Record<string, string> = {
  pending: "Chờ xác nhận",
  accepted: "Đã xác nhận",
  rejected: "Bị từ chối",
  completed: "Hoàn thành",
  cancelled: "Đã huỷ",
};
const STATUS_CLASS: Record<string, string> = {
  pending: "text-yellow bg-yellow-light-4",
  accepted: "text-blue bg-blue/10",
  rejected: "text-red bg-red-light-6",
  completed: "text-green bg-green-light-6",
  cancelled: "text-dark-5 bg-gray-2",
};
const PAYMENT_LABELS: Record<string, string> = {
  unpaid: "Chưa thanh toán",
  paid: "Đã thanh toán",
  cancelled: "Đã huỷ",
};
const PAYMENT_METHOD_LABELS: Record<string, string> = {
  cod: "COD",
  bank_transfer: "Chuyển khoản ngân hàng",
  cash: "Tiền mặt tại quầy",
};
const DELIVERY_LABELS: Record<string, string> = {
  delivery: "Giao hàng tận nơi",
  pickup: "Nhận tại cửa hàng",
};
const SHIPPING_LABELS: Record<string, string> = {
  pending: "Chờ xử lý",
  packing: "Đang đóng gói",
  shipping: "Đang vận chuyển",
  delivered: "Đã giao hàng",
  failed: "Giao hàng thất bại",
};

function fmt(n: string | number) {
  return Number(n).toLocaleString("vi-VN");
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
        <span>Tổng tiền hàng</span>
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

    </div>
  </div>
);

// ─── Main Component ───────────────────────────────────────────────────────────

const SalerOrderDetail = ({ orderId }: { orderId: number }) => {
  const router = useRouter();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [invoice, setInvoice] = useState<Invoice | null>(null);

  // Update form
  const [status, setStatus] = useState("");
  const [shippingStatus, setShippingStatus] = useState("");
  const [trackingNumber, setTrackingNumber] = useState("");
  const [note, setNote] = useState("");
  const [updating, setUpdating] = useState(false);
  const [updateMsg, setUpdateMsg] = useState("");

  const load = useCallback(async () => {
    try {
      const data = await getOrderDetail(orderId);
      setOrder(data);
      setStatus(data.status);
      setShippingStatus(data.shipping_status);
      setTrackingNumber(data.tracking_number ?? "");
      setNote(data.note ?? "");
      if (data.payment_status === "paid") {
        const inv = await fetchInvoiceByOrder(orderId);
        setInvoice(inv);
      }
    } catch {
      // handled by null order
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    const u = getStoredUser();
    if (!u || !["saler", "branch_manager", "admin"].includes(u.role)) {
      router.replace("/");
      return;
    }
    load();
  }, [router, load]);

  const handleUpdate = async () => {
    if (!order) return;
    setUpdating(true);
    setUpdateMsg("");
    const payload: UpdateOrderPayload = {};
    if (status !== order.status) payload.status = status;
    if (shippingStatus !== order.shipping_status) payload.shipping_status = shippingStatus;
    if (trackingNumber !== (order.tracking_number ?? "")) payload.tracking_number = trackingNumber;
    if (note !== (order.note ?? "")) payload.note = note;
    if (Object.keys(payload).length === 0) {
      setUpdateMsg("Không có thay đổi.");
      setUpdating(false);
      return;
    }
    try {
      const updated = await updateOrder(order.id, payload);
      setOrder(updated);
      setUpdateMsg("Cập nhật thành công!");
    } catch (err: unknown) {
      const e = err as { response?: { data?: unknown } };
      setUpdateMsg(JSON.stringify(e?.response?.data) || "Cập nhật thất bại.");
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return <div className="py-24 text-center text-dark-5">Đang tải...</div>;
  }
  if (!order) {
    return <div className="py-24 text-center text-red">Không tìm thấy đơn hàng.</div>;
  }

  const canPay = order.payment_status === "unpaid" && order.status !== "cancelled" && order.status !== "rejected";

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
            <h1 className="text-2xl font-bold text-dark">Đơn hàng #{order.id}</h1>
            <p className="text-xs text-dark-5 mt-1">
              Tạo lúc: {new Date(order.created_at).toLocaleString("vi-VN")}
            </p>
          </div>
          <div className="text-right space-y-1.5">
            <span className={`inline-block text-sm px-3 py-1 rounded-full font-medium ${STATUS_CLASS[order.status] ?? "text-dark bg-gray-2"}`}>
              {STATUS_LABELS[order.status] ?? order.status}
            </span>
            <div>
              <span className={`inline-block text-xs px-2 py-0.5 rounded-full ${order.payment_status === "paid" ? "text-green-600 bg-green-50" : "text-orange-600 bg-orange-50"}`}>
                {PAYMENT_LABELS[order.payment_status] ?? order.payment_status}
              </span>
            </div>
          </div>
        </div>

        <div className="grid lg:grid-cols-5 gap-5">
          {/* LEFT col */}
          <div className="lg:col-span-3 space-y-5">
            {/* Customer info */}
            <div className="bg-white rounded-xl border border-gray-3 p-5">
              <h2 className="font-semibold text-dark mb-3 text-sm uppercase text-dark-5">Khách hàng</h2>
              <p className="font-medium text-dark">{order.customer_display_name}</p>
              {order.customer_phone && <p className="text-sm text-dark-5">{order.customer_phone}</p>}
              {order.customer_username && <p className="text-xs text-dark-5">@{order.customer_username}</p>}
            </div>

            {/* Order info */}
            <div className="bg-white rounded-xl border border-gray-3 p-5">
              <h2 className="font-semibold text-sm uppercase text-dark-5 mb-3">Thông tin đơn</h2>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <p className="text-dark-5 text-xs mb-0.5">Phương thức nhận</p>
                  <p className="text-dark font-medium">{DELIVERY_LABELS[order.delivery_method] ?? order.delivery_method}</p>
                </div>
                <div>
                  <p className="text-dark-5 text-xs mb-0.5">Thanh toán</p>
                  <p className="text-dark font-medium">{PAYMENT_METHOD_LABELS[order.payment_method] ?? order.payment_method}</p>
                </div>
                {order.delivery_method === "delivery" && order.shipping_status && (
                  <div>
                    <p className="text-dark-5 text-xs mb-0.5">Vận chuyển</p>
                    <p className="text-dark font-medium">{SHIPPING_LABELS[order.shipping_status] ?? order.shipping_status}</p>
                  </div>
                )}
                {order.shipping_address && (
                  <div className="col-span-2">
                    <p className="text-dark-5 text-xs mb-0.5">Địa chỉ giao hàng</p>
                    <p className="text-dark">{order.shipping_address}</p>
                  </div>
                )}
                {order.pickup_branch_name && (
                  <div className="col-span-2">
                    <p className="text-dark-5 text-xs mb-0.5">Chi nhánh nhận</p>
                    <p className="text-dark">{order.pickup_branch_name}</p>
                  </div>
                )}
                {order.tracking_number && (
                  <div>
                    <p className="text-dark-5 text-xs mb-0.5">Mã vận đơn</p>
                    <p className="text-dark">{order.tracking_number}</p>
                  </div>
                )}
                {order.note && (
                  <div className="col-span-2">
                    <p className="text-dark-5 text-xs mb-0.5">Ghi chú</p>
                    <p className="text-dark">{order.note}</p>
                  </div>
                )}
                {order.saler_name && (
                  <div>
                    <p className="text-dark-5 text-xs mb-0.5">Nhân viên phụ trách</p>
                    <p className="text-dark">{order.saler_name}</p>
                  </div>
                )}
              </div>
            </div>

            {/* Items */}
            <div className="bg-white rounded-xl border border-gray-3 p-5">
              <h2 className="font-semibold text-sm uppercase text-dark-5 mb-3">Sản phẩm</h2>
              <div className="space-y-2">
                {order.items.map((item) => (
                  <div key={item.id} className="flex justify-between items-center text-sm border-b border-gray-3 pb-2 last:border-0 last:pb-0">
                    <div>
                      <p className="text-dark font-medium">{item.product_name}</p>
                      <p className="text-dark-5 text-xs">{fmt(item.price)}đ × {item.quantity}</p>
                    </div>
                    <p className="text-dark font-semibold shrink-0">{fmt(item.subtotal)}đ</p>
                  </div>
                ))}
              </div>
              <div className="flex justify-between items-center pt-3 mt-3 border-t border-gray-3 font-semibold text-dark">
                <span>Tổng cộng</span>
                <span>{fmt(order.total_amount)}đ</span>
              </div>
            </div>
          </div>

          {/* RIGHT col */}
          <div className="lg:col-span-2 space-y-5">
            {/* Payment action */}
            {canPay && (
              <div className="bg-white rounded-xl border border-gray-3 p-5">
                <h2 className="font-semibold text-sm uppercase text-dark-5 mb-3">Thanh toán</h2>
                <p className="text-sm text-dark-5 mb-4">
                  Tổng cần thu: <span className="text-dark font-semibold">{fmt(order.total_amount)}đ</span>
                </p>
                <button
                  onClick={() => router.push(`/saler/order/${order.id}/payment`)}
                  className="w-full py-3 bg-blue text-white rounded-[5px] font-medium hover:bg-blue-dark ease-out duration-200"
                >
                  💳 Thu tiền & Xuất hóa đơn
                </button>
              </div>
            )}

            {/* Invoice receipt (after payment) */}
            {invoice && <InvoiceReceipt invoice={invoice} />}

            {/* Update form */}
            <div className="bg-white rounded-xl border border-gray-3 p-5">
              <h2 className="font-semibold text-sm uppercase text-dark-5 mb-3">Cập nhật đơn hàng</h2>
              <div className="space-y-3">
                <div>
                  <label className="block text-xs text-dark-5 mb-1">Trạng thái đơn</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    className="w-full border border-gray-3 rounded-[5px] py-2 px-3 text-sm focus:outline-none focus:border-blue"
                  >
                    <option value="pending">Chờ xác nhận</option>
                    <option value="accepted">Đã xác nhận</option>
                    <option value="completed">Hoàn thành</option>
                    <option value="rejected">Bị từ chối</option>
                    <option value="cancelled">Đã huỷ</option>
                  </select>
                </div>

                {order.delivery_method === "delivery" && (
                  <>
                    <div>
                      <label className="block text-xs text-dark-5 mb-1">Vận chuyển</label>
                      <select
                        value={shippingStatus}
                        onChange={(e) => setShippingStatus(e.target.value)}
                        className="w-full border border-gray-3 rounded-[5px] py-2 px-3 text-sm focus:outline-none focus:border-blue"
                      >
                        <option value="pending">Chờ xử lý</option>
                        <option value="packing">Đang đóng gói</option>
                        <option value="shipping">Đang vận chuyển</option>
                        <option value="delivered">Đã giao hàng</option>
                        <option value="failed">Giao hàng thất bại</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs text-dark-5 mb-1">Mã vận đơn</label>
                      <input
                        type="text"
                        value={trackingNumber}
                        onChange={(e) => setTrackingNumber(e.target.value)}
                        placeholder="Nhập mã vận đơn..."
                        className="w-full border border-gray-3 rounded-[5px] py-2 px-3 text-sm focus:outline-none focus:border-blue"
                      />
                    </div>
                  </>
                )}

                <div>
                  <label className="block text-xs text-dark-5 mb-1">Ghi chú</label>
                  <textarea
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    rows={2}
                    className="w-full border border-gray-3 rounded-[5px] py-2 px-3 text-sm focus:outline-none focus:border-blue resize-none"
                  />
                </div>

                {updateMsg && (
                  <p className={`text-sm ${updateMsg.includes("thành công") ? "text-green" : "text-red"}`}>
                    {updateMsg}
                  </p>
                )}

                <button
                  onClick={handleUpdate}
                  disabled={updating}
                  className="w-full py-2.5 bg-blue text-white rounded-[5px] font-medium hover:bg-blue-dark disabled:opacity-60"
                >
                  {updating ? "Đang lưu..." : "Lưu thay đổi"}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default SalerOrderDetail;
