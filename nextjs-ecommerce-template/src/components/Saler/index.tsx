"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  getSalerOrders,
  getSalerOrdersPaged,
  getOrderDetail,
  Order,
} from "@/services/order.api";
import { getStoredUser } from "@/services/auth.api";
import OrderRow from "./OrderRow";
import OrderDetailPanel from "./OrderDetailPanel";


const SalerDashboard = () => {
  const router = useRouter();
  const [tab, setTab] = useState<"available" | "takeon">("available");
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [mySearch, setMySearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [myStatus, setMyStatus] = useState("");
  const [shippingStatusFilter, setShippingStatusFilter] = useState("");
  const [paymentStatusFilter, setPaymentStatusFilter] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const PAGE_SIZE = 20;

  // Guard: saler only
  useEffect(() => {
    const user = getStoredUser();
    if (!user) {
      router.push("/signin");
    } else if (user.role !== "saler") {
      router.push("/");
    }
  }, [router]);

  // Debounce search
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(mySearch), 400);
    return () => clearTimeout(t);
  }, [mySearch]);

  // Reset to page 1 when filters or tab change
  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch, myStatus, shippingStatusFilter, paymentStatusFilter, tab]);

  const fetchOrders = useCallback(() => {
    setLoading(true);
    if (tab === "available") {
      setSelectedOrder(null);
      getSalerOrders("available")
        .then(setOrders)
        .catch(() => setOrders([]))
        .finally(() => setLoading(false));
    } else {
      const params: Record<string, string> = { page: String(currentPage) };
      if (debouncedSearch) params.search = debouncedSearch;
      if (myStatus) params.status = myStatus;
      if (shippingStatusFilter) params.shipping_status = shippingStatusFilter;
      if (paymentStatusFilter) params.payment_status = paymentStatusFilter;
      getSalerOrdersPaged(params)
        .then((res) => { setOrders(res.results); setTotalCount(res.count); })
        .catch(() => { setOrders([]); setTotalCount(0); })
        .finally(() => setLoading(false));
    }
  }, [tab, currentPage, debouncedSearch, myStatus, shippingStatusFilter, paymentStatusFilter]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const handleSelectOrder = async (order: Order) => {
    if (tab === "takeon") {
      router.push(`/saler/order/${order.id}`);
      return;
    }
    if (selectedOrder?.id === order.id) {
      setSelectedOrder(null);
      return;
    }
    setDetailLoading(true);
    try {
      const detail = await getOrderDetail(order.id);
      setSelectedOrder(detail);
    } catch {
      setSelectedOrder(order);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleAccepted = () => {
    setTab("takeon");
  };

  const handleUpdated = (updated: Order) => {
    setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
    setSelectedOrder(updated);
  };

  const totalPages = Math.ceil(totalCount / PAGE_SIZE);

  return (
    <section className="py-12 bg-gray-2 min-h-screen">
      <div className="max-w-[1170px] w-full mx-auto px-4 sm:px-8 xl:px-0">

        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-dark">Trang Bán Hàng</h1>
          <Link
            href="/saler/customers"
            className="flex items-center gap-2 border border-gray-3 bg-white text-dark text-sm px-4 py-2 rounded-lg hover:bg-gray-1 hover:border-blue transition-colors"
          >
            🔍 Tìm khách hàng
          </Link>
        </div>

        {/* Tabs + actions */}
        <div className="flex items-center gap-3 mb-6">
          <div className="flex gap-1 bg-white border border-gray-3 rounded-xl p-1">
            <button
              onClick={() => setTab("available")}
              className={`px-5 py-2 rounded-lg text-sm font-medium transition-colors ${
                tab === "available" ? "bg-blue text-white shadow" : "text-dark hover:bg-gray-1"
              }`}
            >
              📦 Đơn chưa được nhận
            </button>
            <button
              onClick={() => setTab("takeon")}
              className={`px-5 py-2 rounded-lg text-sm font-medium transition-colors ${
                tab === "takeon" ? "bg-blue text-white shadow" : "text-dark hover:bg-gray-1"
              }`}
            >
              📋 Đơn của tôi
            </button>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <button
              onClick={fetchOrders}
              className="px-4 py-2 text-sm text-dark-5 bg-white border border-gray-3 rounded-lg hover:border-blue hover:text-blue transition-colors"
            >
              ↻ Làm mới
            </button>
            <button
              onClick={() => router.push("/saler/order/create")}
              className="px-4 py-2 text-sm bg-blue text-white rounded-lg hover:bg-blue-dark transition-colors font-medium"
            >
              + Tạo đơn hàng
            </button>
          </div>
        </div>

        {/* "Đơn của tôi" search + status filter */}
        {tab === "takeon" && (
          <div className="flex flex-wrap gap-3 mb-5">
            <input
              type="text"
              value={mySearch}
              onChange={(e) => setMySearch(e.target.value)}
              placeholder="Tìm khách hàng (tên, SĐT)..."
              className="flex-1 min-w-[200px] border border-gray-3 rounded-[5px] px-3 py-2 text-sm bg-white focus:outline-none focus:border-blue"
            />
            <select aria-label="Trạng thái chính"
              value={myStatus}
              onChange={(e) => setMyStatus(e.target.value)}
              className="border border-gray-3 rounded-[5px] px-3 py-2 text-sm bg-white text-dark focus:outline-none focus:border-blue"
            >
              <option value="">Trạng thái chính</option>
              <option value="pending">Chờ xác nhận</option>
              <option value="accepted">Đã xác nhận</option>
              <option value="completed">Hoàn thành</option>
              <option value="cancelled">Đã hủy</option>
            </select>
            <select
              value={shippingStatusFilter}
              onChange={(e) => setShippingStatusFilter(e.target.value)}
              className="border border-gray-3 bg-white rounded-lg px-3 py-2 text-sm"
            >
              <option value="">Trạng thái giao hàng</option>
              <option value="pending">Chờ xử lý</option>
              <option value="packing">Đang đóng gói</option>
              <option value="shipping">Đang vận chuyển</option>
              <option value="delivered">Đã giao</option>
              <option value="failed">Giao thất bại</option>
            </select>
            <select
              value={paymentStatusFilter}
              onChange={(e) => setPaymentStatusFilter(e.target.value)}
              className="border border-gray-3 bg-white rounded-lg px-3 py-2 text-sm"
            >
              <option value="">Trạng thái thanh toán</option>
              <option value="unpaid">Chưa thanh toán</option>
              <option value="paid">Đã thanh toán</option>
              <option value="cancelled">Đã hủy</option>
            </select>
          </div>
        )}

        {/* Content */}
        <div className="flex flex-col lg:flex-row gap-5">
          {/* Order list */}
          <div className="flex-1 bg-white rounded-xl border border-gray-3 overflow-hidden">
            {/* Column headers (desktop) */}
            <div className="hidden md:flex items-center gap-4 px-5 py-3 bg-gray-2 border-b border-gray-3">
              <div className="w-[70px] shrink-0">
                <p className="text-2xs font-medium text-dark-5 uppercase">Mã đơn</p>
              </div>
              <div className="w-[110px] shrink-0">
                <p className="text-2xs font-medium text-dark-5 uppercase">Ngày đặt</p>
              </div>
              <div className="flex-1">
                <p className="text-2xs font-medium text-dark-5 uppercase">Khách hàng</p>
              </div>
              <div className="w-[120px] shrink-0">
                <p className="text-2xs font-medium text-dark-5 uppercase">Trạng thái</p>
              </div>
              <div className="w-[120px] shrink-0">
                <p className="text-2xs font-medium text-dark-5 uppercase">Giao hàng</p>
              </div>
              <div className="w-[120px] shrink-0">
                <p className="text-2xs font-medium text-dark-5 uppercase">Thanh toán</p>
              </div>
              <div className="w-[100px] shrink-0 text-right">
                <p className="text-2xs font-medium text-dark-5 uppercase">Tổng tiền</p>
              </div>
            </div>

            {loading ? (
              <p className="text-center text-dark-5 py-12">Đang tải...</p>
            ) : orders.length === 0 ? (
              <p className="text-center text-dark-5 py-12">
                {tab === "available"
                  ? "Không có đơn hàng chờ nhận."
                  : "Không tìm thấy đơn hàng nào."}
              </p>
            ) : (
              orders.map((order) => (
                <OrderRow
                  key={order.id}
                  order={order}
                  selected={selectedOrder?.id === order.id}
                  onSelect={() => handleSelectOrder(order)}
                />
              ))
            )}

            {/* Pagination — "Đơn của tôi" only */}
            {tab === "takeon" && !loading && totalPages > 1 && (
              <div className="flex items-center justify-between px-5 py-3 border-t border-gray-3 bg-gray-1">
                <p className="text-xs text-dark-5">
                  {totalCount} đơn · Trang {currentPage}/{totalPages}
                </p>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="px-3 py-1.5 text-xs border border-gray-3 rounded-[5px] hover:border-blue hover:text-blue disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Trang Trước
                  </button>
                  {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                    const start = Math.max(1, Math.min(currentPage - 2, totalPages - 4));
                    const page = start + i;
                    return (
                      <button
                        key={page}
                        onClick={() => setCurrentPage(page)}
                        className={`w-8 h-8 text-xs rounded-[5px] ${
                          page === currentPage
                            ? "bg-blue text-white"
                            : "border border-gray-3 hover:border-blue hover:text-blue"
                        }`}
                      >
                        {page}
                      </button>
                    );
                  })}
                  <button
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className="px-3 py-1.5 text-xs border border-gray-3 rounded-[5px] hover:border-blue hover:text-blue disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Trang Tiếp
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Detail panel — "available" tab only */}
          {tab === "available" && (selectedOrder || detailLoading) && (
            <div className="w-full lg:w-[420px] shrink-0">
              {detailLoading ? (
                <div className="bg-white rounded-xl border border-gray-3 flex items-center justify-center h-40">
                  <p className="text-dark-5">Đang tải chi tiết...</p>
                </div>
              ) : selectedOrder ? (
                <OrderDetailPanel
                  order={selectedOrder}
                  mode={tab}
                  onAccepted={handleAccepted}
                  onUpdated={handleUpdated}
                  onClose={() => setSelectedOrder(null)}
                />
              ) : null}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default SalerDashboard;
