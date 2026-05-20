"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { getOrderDetail, cancelOrder, Order } from "@/services/order.api";
import { getStoredUser } from "@/services/auth.api";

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
  cod: "Thanh toán khi nhận hàng (COD)",
  bank_transfer: "Chuyển khoản ngân hàng",
  cash: "Tiền mặt tại quầy",
};

const DELIVERY_LABELS: Record<string, string> = {
  delivery: "Giao hàng tận nơi",
  pickup: "Nhận tại cửa hàng",
};

const SHIPPING_STATUS_LABELS: Record<string, string> = {
  pending: "Chờ xử lý",
  packing: "Đang đóng gói",
  shipping: "Đang vận chuyển",
  delivered: "Đã giao",
  failed: "Giao thất bại",
};

interface OrderDetailViewProps {
  orderId: number;
}

const OrderDetailView = ({ orderId }: OrderDetailViewProps) => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isSuccess = searchParams.get("success") === "1";

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    const user = getStoredUser();
    if (!user) {
      router.push("/signin");
      return;
    }
    getOrderDetail(orderId)
      .then(setOrder)
      .catch(() => setError("Không tìm thấy đơn hàng."))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderId]);

  const handleCancel = async () => {
    if (!order) return;
    if (!confirm("Bạn có chắc muốn huỷ đơn hàng này?")) return;
    setCancelling(true);
    try {
      const updated = await cancelOrder(order.id);
      setOrder(updated);
    } catch {
      alert("Không thể huỷ đơn hàng. Vui lòng thử lại.");
    } finally {
      setCancelling(false);
    }
  };

  if (loading) {
    return <div className="py-20 text-center text-dark-5">Đang tải...</div>;
  }

  if (error || !order) {
    return (
      <div className="py-20 text-center">
        <p className="text-red mb-4">{error || "Không tìm thấy đơn hàng."}</p>
        <Link href="/my-account" className="text-blue underline">
          Quay lại tài khoản
        </Link>
      </div>
    );
  }

  const canCancel =
    (order.status === "pending" || order.status === "accepted") &&
    order.payment_status === "unpaid";

  return (
    <div className="max-w-[800px] mx-auto">
      {isSuccess && (
        <div className="mb-6 p-4 bg-green-light-6 text-green rounded-md text-sm font-medium">
          Đặt hàng thành công! Chúng tôi sẽ liên hệ xác nhận sớm.
        </div>
      )}

      <div className="flex items-center justify-between mb-6">
        <h2 className="font-medium text-dark text-xl sm:text-2xl">
          Đơn hàng #{order.id}
        </h2>
        <Link href="/my-account" className="text-blue text-sm hover:underline">
          ← Quay lại tài khoản
        </Link>
      </div>

      {/* Status summary */}
      <div className="bg-white shadow-1 rounded-[10px] p-6 mb-6">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          <div>
            <p className="text-xs text-dark-5 mb-1">Trạng thái đơn hàng</p>
            <span className={`inline-block text-sm py-0.5 px-2.5 rounded-[30px] ${STATUS_CLASS[order.status] || "text-dark bg-gray-2"}`}>
              {STATUS_LABELS[order.status] || order.status}
            </span>
          </div>
          <div>
            <p className="text-xs text-dark-5 mb-1">Thanh toán</p>
            <p className="text-sm text-dark font-medium">
              {PAYMENT_LABELS[order.payment_status] || order.payment_status}
            </p>
          </div>
          <div>
            <p className="text-xs text-dark-5 mb-1">Ngày đặt</p>
            <p className="text-sm text-dark">
              {new Date(order.created_at).toLocaleString("vi-VN")}
            </p>
          </div>
          <div>
            <p className="text-xs text-dark-5 mb-1">Phương thức nhận hàng</p>
            <p className="text-sm text-dark">
              {DELIVERY_LABELS[order.delivery_method] || order.delivery_method}
            </p>
          </div>
          <div>
            <p className="text-xs text-dark-5 mb-1">Phương thức thanh toán</p>
            <p className="text-sm text-dark">
              {PAYMENT_METHOD_LABELS[order.payment_method] || order.payment_method}
            </p>
          </div>
          {order.delivery_method === "delivery" && order.shipping_status && (
            <div>
              <p className="text-xs text-dark-5 mb-1">Trạng thái vận chuyển</p>
              <p className="text-sm text-dark">
                {SHIPPING_STATUS_LABELS[order.shipping_status] || order.shipping_status}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Delivery info */}
      <div className="bg-white shadow-1 rounded-[10px] p-6 mb-6">
        <h3 className="font-medium text-dark mb-4">Thông tin giao nhận</h3>
        {order.delivery_method === "delivery" ? (
          <>
            <p className="text-sm text-dark-5 mb-1">Địa chỉ giao hàng</p>
            <p className="text-sm text-dark">{order.shipping_address || "—"}</p>
            {order.tracking_number && (
              <p className="text-sm text-dark mt-2">
                <span className="text-dark-5">Mã tracking: </span>
                {order.tracking_number}
              </p>
            )}
          </>
        ) : (
          <>
            <p className="text-sm text-dark-5 mb-1">Chi nhánh nhận hàng</p>
            <p className="text-sm text-dark">{order.pickup_branch_name || `Chi nhánh #${order.pickup_branch}`}</p>
          </>
        )}
        {order.note && (
          <p className="text-sm text-dark mt-3">
            <span className="text-dark-5">Ghi chú: </span>{order.note}
          </p>
        )}
      </div>

      {/* Order items */}
      <div className="bg-white shadow-1 rounded-[10px] p-6 mb-6">
        <h3 className="font-medium text-dark mb-4">Sản phẩm đặt mua</h3>
        <div className="border-t border-gray-3">
          {order.items.map((item) => (
            <div key={item.id} className="flex items-center justify-between py-4 border-b border-gray-3 gap-4">
              <div>
                <p className="text-sm text-dark">{item.product_name}</p>
                <p className="text-xs text-dark-5 mt-0.5">
                  {Number(item.price).toLocaleString("vi-VN")} VND × {item.quantity}
                </p>
              </div>
              <p className="text-sm text-dark font-medium whitespace-nowrap">
                {Number(item.subtotal).toLocaleString("vi-VN")} VND
              </p>
            </div>
          ))}
        </div>
        <div className="flex items-center justify-between pt-4">
          <p className="font-medium text-dark">Tổng cộng</p>
          <p className="font-medium text-dark text-lg">
            {Number(order.total_amount).toLocaleString("vi-VN")} VND
          </p>
        </div>
      </div>

      {/* Cancel button */}
      {canCancel && (
        <button
          onClick={handleCancel}
          disabled={cancelling}
          className="w-full flex justify-center font-medium text-white bg-red py-3 px-6 rounded-md ease-out duration-200 hover:bg-opacity-90 disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {cancelling ? "Đang huỷ..." : "Huỷ đơn hàng"}
        </button>
      )}
    </div>
  );
};

export default OrderDetailView;
