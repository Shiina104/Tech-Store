"use client";
import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { fetchRepairTicketsPaged, RepairTicket } from "@/services/repair.api";

const PAGE_SIZE = 10;

const STATUS_LABELS: Record<string, string> = {
  reception: "Đã tiếp nhận",
  repairing: "Đang sửa chữa",
  completed: "Hoàn thành",
  cancelled: "Đã huỷ",
};

const STATUS_CLASS: Record<string, string> = {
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

const RepairTickets = () => {
  const [tickets, setTickets] = useState<RepairTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const load = useCallback((p: number) => {
    setLoading(true);
    fetchRepairTicketsPaged({ page: String(p), page_size: String(PAGE_SIZE), mode: "mine" })
      .then((data) => { setTickets(data.results); setTotal(data.count); })
      .catch(() => setTickets([]))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(page); }, [page, load]);

  if (loading) {
    return (
      <div className="py-9.5 px-4 sm:px-7.5 xl:px-10 text-dark-5">
        Đang tải phiếu sửa chữa...
      </div>
    );
  }

  if (tickets.length === 0) {
    return (
      <p className="py-9.5 px-4 sm:px-7.5 xl:px-10">
        Bạn chưa có phiếu sửa chữa nào.
      </p>
    );
  }

  return (
    <div className="w-full overflow-x-auto">
      <div className="min-w-[770px]">
        {/* Header */}
        <div className="items-center justify-between py-4.5 px-7.5 hidden md:flex">
          <div className="min-w-[80px]">
            <p className="text-custom-sm text-dark">Mã phiếu</p>
          </div>
          <div className="min-w-[150px]">
            <p className="text-custom-sm text-dark">Ngày tạo</p>
          </div>
          <div className="min-w-[160px]">
            <p className="text-custom-sm text-dark">Sản phẩm</p>
          </div>
          <div className="min-w-[140px]">
            <p className="text-custom-sm text-dark">Trạng thái</p>
          </div>
          <div className="min-w-[130px]">
            <p className="text-custom-sm text-dark">Thanh toán</p>
          </div>
          <div className="min-w-[120px]">
            <p className="text-custom-sm text-dark">Chi phí</p>
          </div>
          <div className="min-w-[80px]">
            <p className="text-custom-sm text-dark">Thao tác</p>
          </div>
        </div>

        {tickets.map((t) => (
          <div
            key={t.id}
            className="items-center justify-between border-t border-gray-3 py-5 px-7.5 hidden md:flex"
          >
            <div className="min-w-[80px]">
              <p className="text-custom-sm text-red font-medium">#{t.id}</p>
            </div>
            <div className="min-w-[150px]">
              <p className="text-custom-sm text-dark">
                {new Date(t.created_at).toLocaleDateString("vi-VN")}
              </p>
            </div>
            <div className="min-w-[160px]">
              <p className="text-custom-sm text-dark">
                {t.product_name || t.product_description || "—"}
              </p>
            </div>
            <div className="min-w-[140px]">
              <span
                className={`inline-block text-custom-sm py-0.5 px-2.5 rounded-[30px] ${
                  STATUS_CLASS[t.repair_status] || "text-dark bg-gray-2"
                }`}
              >
                {STATUS_LABELS[t.repair_status] || t.repair_status}
              </span>
            </div>
            <div className="min-w-[130px]">
              <p className="text-custom-sm text-dark">
                {PAYMENT_LABELS[t.payment_status] || t.payment_status}
              </p>
            </div>
            <div className="min-w-[120px]">
              <p className="text-custom-sm text-dark">
                {t.actual_cost
                  ? `${Number(t.actual_cost).toLocaleString("vi-VN")} VND`
                  : t.estimated_cost
                  ? `~${Number(t.estimated_cost).toLocaleString("vi-VN")} VND`
                  : "—"}
              </p>
            </div>
            <div className="min-w-[80px]">
              <Link
                href={`/my-repairs/${t.id}`}
                className="text-custom-sm text-blue hover:underline"
              >
                Chi tiết
              </Link>
            </div>
          </div>
        ))}
      </div>

      {/* Mobile view */}
      {tickets.map((t) => (
        <div
          key={t.id}
          className="block md:hidden border-t border-gray-3 py-4.5 px-7.5"
        >
          <p className="text-custom-sm text-dark">
            <span className="font-bold pr-2">Mã phiếu:</span>
            <span className="text-red">#{t.id}</span>
          </p>
          <p className="text-custom-sm text-dark mt-1">
            <span className="font-bold pr-2">Ngày tạo:</span>
            {new Date(t.created_at).toLocaleDateString("vi-VN")}
          </p>
          <p className="text-custom-sm text-dark mt-1">
            <span className="font-bold pr-2">Sản phẩm:</span>
            {t.product_name || t.product_description || "—"}
          </p>
          <p className="text-custom-sm text-dark mt-1">
            <span className="font-bold pr-2">Trạng thái:</span>
            <span
              className={`inline-block text-custom-sm py-0.5 px-2.5 rounded-[30px] ${
                STATUS_CLASS[t.repair_status] || "text-dark bg-gray-2"
              }`}
            >
              {STATUS_LABELS[t.repair_status] || t.repair_status}
            </span>
          </p>
          <p className="text-custom-sm text-dark mt-1">
            <span className="font-bold pr-2">Thanh toán:</span>
            {PAYMENT_LABELS[t.payment_status] || t.payment_status}
          </p>
          <p className="text-custom-sm text-dark mt-1">
            <span className="font-bold pr-2">Chi phí:</span>
            {t.actual_cost
              ? `${Number(t.actual_cost).toLocaleString("vi-VN")} VND`
              : t.estimated_cost
              ? `~${Number(t.estimated_cost).toLocaleString("vi-VN")} VND`
              : "—"}
          </p>
          <div className="flex gap-3 mt-2">
            <Link
              href={`/my-repairs/${t.id}`}
              className="text-custom-sm text-blue hover:underline"
            >
              Chi tiết
            </Link>
          </div>
        </div>
      ))}

      {totalPages > 1 && (
        <Pagination page={page} totalPages={totalPages} onPage={(p) => setPage(p)} />
      )}
    </div>
  );
};

export default RepairTickets;
