"use client";
import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { getMyOrdersPaged, cancelOrder, Order } from "@/services/order.api";

const PAGE_SIZE = 10;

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

const Pagination = ({ page, totalPages, onPage }: { page: number; totalPages: number; onPage: (p: number) => void }) => (
  <div className="flex items-center justify-center gap-2 py-4 border-t border-gray-3">
    <button
      disabled={page === 1}
      onClick={() => onPage(page - 1)}
      className="px-3 py-1 text-sm border border-gray-3 rounded-md text-dark hover:border-blue disabled:opacity-40 disabled:cursor-not-allowed"
    >
      ←
    </button>
    {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
      <button
        key={p}
        onClick={() => onPage(p)}
        className={`px-3 py-1 text-sm rounded-md border ${
          p === page ? "bg-blue text-white border-blue" : "border-gray-3 text-dark hover:border-blue"
        }`}
      >
        {p}
      </button>
    ))}
    <button
      disabled={page === totalPages}
      onClick={() => onPage(page + 1)}
      className="px-3 py-1 text-sm border border-gray-3 rounded-md text-dark hover:border-blue disabled:opacity-40 disabled:cursor-not-allowed"
    >
      →
    </button>
  </div>
);

const Orders = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const fetchOrders = useCallback((p: number) => {
    setLoading(true);
    getMyOrdersPaged(p, PAGE_SIZE, "mine")
      .then((data) => { setOrders(data.results); setTotal(data.count); })
      .catch(() => setOrders([]))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { fetchOrders(page); }, [page, fetchOrders]);

  const handleCancel = async (id: number) => {
    if (!confirm("Bạn có chắc muốn huỷ đơn hàng này?")) return;
    setCancelling(id);
    try {
      await cancelOrder(id);
      fetchOrders(page);
    } catch {
      alert("Không thể huỷ đơn hàng. Vui lòng thử lại.");
    } finally {
      setCancelling(null);
    }
  };

  if (loading) {
    return <div className="py-9.5 px-4 sm:px-7.5 xl:px-10 text-dark-5">Đang tải đơn hàng...</div>;
  }

  if (orders.length === 0) {
    return (
      <p className="py-9.5 px-4 sm:px-7.5 xl:px-10">
        Bạn chưa có đơn hàng nào.
      </p>
    );
  }

  return (
    <div className="w-full overflow-x-auto">
      <div className="min-w-[770px]">
        {/* Header */}
        <div className="items-center justify-between py-4.5 px-7.5 hidden md:flex">
          <div className="min-w-[90px]">
            <p className="text-custom-sm text-dark">Mã đơn</p>
          </div>
          <div className="min-w-[140px]">
            <p className="text-custom-sm text-dark">Ngày đặt</p>
          </div>
          <div className="min-w-[130px]">
            <p className="text-custom-sm text-dark">Trạng thái</p>
          </div>
          <div className="min-w-[130px]">
            <p className="text-custom-sm text-dark">Thanh toán</p>
          </div>
          <div className="min-w-[120px]">
            <p className="text-custom-sm text-dark">Tổng tiền</p>
          </div>
          <div className="min-w-[130px]">
            <p className="text-custom-sm text-dark">Thao tác</p>
          </div>
        </div>

        {orders.map((order) => (
          <div
            key={order.id}
            className="items-center justify-between border-t border-gray-3 py-5 px-7.5 hidden md:flex"
          >
            <div className="min-w-[90px]">
              <p className="text-custom-sm text-red font-medium">#{order.id}</p>
            </div>
            <div className="min-w-[140px]">
              <p className="text-custom-sm text-dark">
                {new Date(order.created_at).toLocaleDateString("vi-VN")}
              </p>
            </div>
            <div className="min-w-[130px]">
              <span
                className={`inline-block text-custom-sm py-0.5 px-2.5 rounded-[30px] ${
                  STATUS_CLASS[order.status] || "text-dark bg-gray-2"
                }`}
              >
                {STATUS_LABELS[order.status] || order.status}
              </span>
            </div>
            <div className="min-w-[130px]">
              <p className="text-custom-sm text-dark">
                {PAYMENT_LABELS[order.payment_status] || order.payment_status}
              </p>
            </div>
            <div className="min-w-[120px]">
              <p className="text-custom-sm text-dark">
                {Number(order.total_amount).toLocaleString("vi-VN")} VND
              </p>
            </div>
            <div className="min-w-[130px] flex gap-3 flex-wrap">
              <Link
                href={`/my-orders/${order.id}`}
                className="text-custom-sm text-blue hover:underline"
              >
                Chi tiết
              </Link>
              {(order.status === "pending" || order.status === "accepted") &&
                order.payment_status === "unpaid" && (
                  <button
                    onClick={() => handleCancel(order.id)}
                    disabled={cancelling === order.id}
                    className="text-custom-sm text-red hover:underline disabled:opacity-50"
                  >
                    {cancelling === order.id ? "Đang huỷ..." : "Huỷ"}
                  </button>
                )}
            </div>
          </div>
        ))}
      </div>

      {/* Mobile view */}
      {orders.map((order) => (
        <div key={order.id} className="block md:hidden border-t border-gray-3 py-4.5 px-7.5">
          <p className="text-custom-sm text-dark">
            <span className="font-bold pr-2">Mã đơn:</span>
            <span className="text-red">#{order.id}</span>
          </p>
          <p className="text-custom-sm text-dark mt-1">
            <span className="font-bold pr-2">Ngày đặt:</span>
            {new Date(order.created_at).toLocaleDateString("vi-VN")}
          </p>
          <p className="text-custom-sm text-dark mt-1">
            <span className="font-bold pr-2">Trạng thái:</span>
            <span className={`inline-block py-0.5 px-2 rounded-[30px] ${STATUS_CLASS[order.status] || ""}`}>
              {STATUS_LABELS[order.status] || order.status}
            </span>
          </p>
          <p className="text-custom-sm text-dark mt-1">
            <span className="font-bold pr-2">Thanh toán:</span>
            {PAYMENT_LABELS[order.payment_status] || order.payment_status}
          </p>
          <p className="text-custom-sm text-dark mt-1">
            <span className="font-bold pr-2">Tổng:</span>
            {Number(order.total_amount).toLocaleString("vi-VN")} VND
          </p>
          <div className="flex gap-3 mt-2">
            <Link href={`/my-orders/${order.id}`} className="text-custom-sm text-blue hover:underline">
              Chi tiết
            </Link>
            {(order.status === "pending" || order.status === "accepted") &&
              order.payment_status === "unpaid" && (
                <button
                  onClick={() => handleCancel(order.id)}
                  disabled={cancelling === order.id}
                  className="text-custom-sm text-red hover:underline disabled:opacity-50"
                >
                  {cancelling === order.id ? "Đang huỷ..." : "Huỷ"}
                </button>
              )}
          </div>
        </div>
      ))}

      {totalPages > 1 && (
        <Pagination page={page} totalPages={totalPages} onPage={(p) => { setPage(p); }} />
      )}
    </div>
  );
};

export default Orders;
