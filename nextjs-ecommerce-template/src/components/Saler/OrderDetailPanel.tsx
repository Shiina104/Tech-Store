"use client";

import { useState, useEffect } from "react";
import { Order, UpdateOrderPayload, acceptOrder, updateOrder } from "@/services/order.api";
import { DELIVERY_LABELS, PAYMENT_METHOD_LABELS } from "./helpers";

const OrderDetailPanel = ({
  order,
  mode,
  onAccepted,
  onUpdated,
  onClose,
}: {
  order: Order;
  mode: "available" | "takeon";
  onAccepted: () => void;
  onUpdated: (updated: Order) => void;
  onClose: () => void;
}) => {
  const [accepting, setAccepting] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [msg, setMsg] = useState("");

  const [status, setStatus] = useState(order.status);
  const [paymentStatus, setPaymentStatus] = useState(order.payment_status);
  const [shippingStatus, setShippingStatus] = useState(order.shipping_status);
  const [trackingNumber, setTrackingNumber] = useState(order.tracking_number ?? "");
  const [note, setNote] = useState(order.note ?? "");

  useEffect(() => {
    setStatus(order.status);
    setPaymentStatus(order.payment_status);
    setShippingStatus(order.shipping_status);
    setTrackingNumber(order.tracking_number ?? "");
    setNote(order.note ?? "");
    setMsg("");
  }, [order]);

  const handleAccept = async () => {
    if (!confirm(`Bạn muốn nhận đơn hàng #${order.id}?`)) return;
    setAccepting(true);
    setMsg("");
    try {
      await acceptOrder(order.id);
      onAccepted();
    } catch (e: unknown) {
      const err = e as { response?: { data?: { error?: string } } };
      setMsg(err?.response?.data?.error || "Không thể nhận đơn. Vui lòng thử lại.");
    } finally {
      setAccepting(false);
    }
  };

  const handleUpdate = async () => {
    setUpdating(true);
    setMsg("");
    const payload: UpdateOrderPayload = {};
    if (status !== order.status) payload.status = status;
    if (paymentStatus !== order.payment_status) payload.payment_status = paymentStatus;
    if (shippingStatus !== order.shipping_status) payload.shipping_status = shippingStatus;
    if (trackingNumber !== (order.tracking_number ?? "")) payload.tracking_number = trackingNumber;
    if (note !== (order.note ?? "")) payload.note = note;

    if (Object.keys(payload).length === 0) {
      setMsg("Không có thay đổi nào.");
      setUpdating(false);
      return;
    }

    try {
      const updated = await updateOrder(order.id, payload);
      onUpdated(updated);
      setMsg("Cập nhật thành công!");
    } catch (e: unknown) {
      const err = e as { response?: { data?: unknown } };
      const errData = err?.response?.data;
      const errMsg = typeof errData === "string" ? errData : JSON.stringify(errData);
      setMsg(errMsg || "Cập nhật thất bại.");
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="bg-white rounded-xl border border-gray-3 h-full overflow-y-auto">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-gray-3">
        <h3 className="font-medium text-dark text-lg">Đơn hàng #{order.id}</h3>
        <button onClick={onClose} className="text-dark-5 hover:text-dark text-xl leading-none">
          ✕
        </button>
      </div>

      <div className="px-6 py-5 space-y-5">
        {/* Customer info */}
        <div>
          <p className="text-xs font-medium text-dark-5 uppercase mb-2">Khách hàng</p>
          <p className="text-sm text-dark font-medium">{order.customer_display_name}</p>
          {order.customer_phone && (
            <p className="text-sm text-dark-5">{order.customer_phone}</p>
          )}
          {order.customer_username && (
            <p className="text-2xs text-dark-5">@{order.customer_username}</p>
          )}
        </div>

        {/* Order info */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <p className="text-xs text-dark-5 mb-0.5">Ngày đặt</p>
            <p className="text-sm text-dark">
              {new Date(order.created_at).toLocaleString("vi-VN")}
            </p>
          </div>
          <div>
            <p className="text-xs text-dark-5 mb-0.5">Phương thức nhận</p>
            <p className="text-sm text-dark">{DELIVERY_LABELS[order.delivery_method] || order.delivery_method}</p>
          </div>
          <div>
            <p className="text-xs text-dark-5 mb-0.5">Thanh toán</p>
            <p className="text-sm text-dark">{PAYMENT_METHOD_LABELS[order.payment_method] || order.payment_method}</p>
          </div>
          {order.shipping_address && (
            <div className="col-span-2">
              <p className="text-xs text-dark-5 mb-0.5">Địa chỉ giao hàng</p>
              <p className="text-sm text-dark">{order.shipping_address}</p>
            </div>
          )}
          {order.pickup_branch_name && (
            <div>
              <p className="text-xs text-dark-5 mb-0.5">Chi nhánh nhận</p>
              <p className="text-sm text-dark">{order.pickup_branch_name}</p>
            </div>
          )}
          {order.saler_name && (
            <div>
              <p className="text-xs text-dark-5 mb-0.5">Nhân viên phụ trách</p>
              <p className="text-sm text-dark">{order.saler_name}</p>
            </div>
          )}
        </div>

        {/* Items */}
        <div>
          <p className="text-xs font-medium text-dark-5 uppercase mb-2">Sản phẩm</p>
          <div className="space-y-2">
            {order.items.map((item) => (
              <div key={item.id} className="flex justify-between items-center text-sm">
                <span className="text-dark">
                  {item.product_name} × {item.quantity}
                </span>
                <span className="text-dark font-medium">
                  {Number(item.subtotal).toLocaleString("vi-VN")}đ
                </span>
              </div>
            ))}
          </div>
          <div className="flex justify-between items-center mt-3 pt-3 border-t border-gray-3">
            <span className="text-sm font-medium text-dark">Tổng cộng</span>
            <span className="text-sm font-medium text-dark">
              {Number(order.total_amount).toLocaleString("vi-VN")}đ
            </span>
          </div>
        </div>

        {/* Available mode: Accept button */}
        {mode === "available" && (
          <div className="pt-2">
            <button
              onClick={handleAccept}
              disabled={accepting}
              className="w-full py-3 px-6 bg-blue text-white rounded-[5px] font-medium hover:bg-blue-dark ease-out duration-200 disabled:opacity-60"
            >
              {accepting ? "Đang nhận đơn..." : "✔ Nhận đơn hàng này"}
            </button>
          </div>
        )}

        {/* My-orders mode: Update form */}
        {mode === "takeon" && (
          <div className="space-y-4 pt-2">
            <p className="text-xs font-medium text-dark-5 uppercase">Cập nhật đơn hàng</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Order status */}
              <div>
                <label className="block text-xs text-dark-5 mb-1">Trạng thái đơn</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="w-full border border-gray-3 rounded-[5px] py-2 px-3 text-sm text-dark focus:outline-none focus:border-blue"
                >
                  <option value="pending">Chờ xác nhận</option>
                  <option value="accepted">Đã xác nhận</option>
                  <option value="completed">Hoàn thành</option>
                  <option value="rejected">Bị từ chối</option>
                  <option value="cancelled">Đã huỷ</option>
                </select>
              </div>

              {/* Payment status */}
              <div>
                <label className="block text-xs text-dark-5 mb-1">Thanh toán</label>
                <select
                  value={paymentStatus}
                  onChange={(e) => setPaymentStatus(e.target.value)}
                  className="w-full border border-gray-3 rounded-[5px] py-2 px-3 text-sm text-dark focus:outline-none focus:border-blue"
                >
                  <option value="unpaid">Chưa thanh toán</option>
                  <option value="paid">Đã thanh toán</option>
                  <option value="cancelled">Đã huỷ</option>
                </select>
              </div>

              {/* Shipping status */}
              {order.delivery_method === "delivery" && (
                <div>
                  <label className="block text-xs text-dark-5 mb-1">Vận chuyển</label>
                  <select
                    value={shippingStatus}
                    onChange={(e) => setShippingStatus(e.target.value)}
                    className="w-full border border-gray-3 rounded-[5px] py-2 px-3 text-sm text-dark focus:outline-none focus:border-blue"
                  >
                    <option value="pending">Chờ xử lý</option>
                    <option value="packing">Đang đóng gói</option>
                    <option value="shipping">Đang vận chuyển</option>
                    <option value="delivered">Đã giao hàng</option>
                    <option value="failed">Giao hàng thất bại</option>
                  </select>
                </div>
              )}

              {/* Tracking number */}
              {order.delivery_method === "delivery" && (
                <div>
                  <label className="block text-xs text-dark-5 mb-1">Mã vận đơn</label>
                  <input
                    type="text"
                    value={trackingNumber}
                    onChange={(e) => setTrackingNumber(e.target.value)}
                    placeholder="Nhập mã vận đơn..."
                    className="w-full border border-gray-3 rounded-[5px] py-2 px-3 text-sm text-dark focus:outline-none focus:border-blue"
                  />
                </div>
              )}
            </div>

            {/* Note */}
            <div>
              <label className="block text-xs text-dark-5 mb-1">Ghi chú</label>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={2}
                placeholder="Ghi chú nội bộ..."
                className="w-full border border-gray-3 rounded-[5px] py-2 px-3 text-sm text-dark focus:outline-none focus:border-blue resize-none"
              />
            </div>

            <button
              onClick={handleUpdate}
              disabled={updating}
              className="w-full py-2.5 px-6 bg-blue text-white rounded-[5px] font-medium hover:bg-blue-dark ease-out duration-200 disabled:opacity-60"
            >
              {updating ? "Đang lưu..." : "Lưu thay đổi"}
            </button>
          </div>
        )}

        {msg && (
          <p className={`text-sm mt-2 ${msg.includes("thành công") ? "text-green" : "text-red"}`}>
            {msg}
          </p>
        )}
      </div>
    </div>
  );
};

export default OrderDetailPanel;
