"use client";
import React, { useEffect, useState, useCallback } from "react";
import { fetchWarrantiesPaged, Warranty } from "@/services/warranty.api";

const PAGE_SIZE = 10;

const STATUS_CLASS = (daysRemaining: string) => {
  const days = Number(daysRemaining);
  if (isNaN(days) || days <= 0) return "text-red bg-red-light-6";
  if (days <= 30) return "text-yellow bg-yellow-light-4";
  return "text-green bg-green-light-6";
};

const STATUS_LABEL = (daysRemaining: string) => {
  const days = Number(daysRemaining);
  if (isNaN(days) || days <= 0) return "Hết hạn";
  return `Còn ${days} ngày`;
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

const Warranties = () => {
  const [warranties, setWarranties] = useState<Warranty[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const load = useCallback((p: number) => {
    setLoading(true);
    fetchWarrantiesPaged(p, PAGE_SIZE)
      .then((data) => { setWarranties(data.results); setTotal(data.count); })
      .catch(() => setWarranties([]))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(page); }, [page, load]);

  if (loading) {
    return (
      <div className="py-9.5 px-4 sm:px-7.5 xl:px-10 text-dark-5">
        Đang tải thông tin bảo hành...
      </div>
    );
  }

  if (warranties.length === 0) {
    return (
      <p className="py-9.5 px-4 sm:px-7.5 xl:px-10">
        Bạn chưa có sản phẩm bảo hành nào.
      </p>
    );
  }

  return (
    <div className="w-full overflow-x-auto">
      <div className="min-w-[770px]">
        {/* Header */}
        <div className="items-center justify-between py-4.5 px-7.5 hidden md:flex">
          <div className="min-w-[80px]">
            <p className="text-custom-sm text-dark">Mã BH</p>
          </div>
          <div className="min-w-[200px]">
            <p className="text-custom-sm text-dark">Sản phẩm</p>
          </div>
          <div className="min-w-[130px]">
            <p className="text-custom-sm text-dark">Ngày bắt đầu</p>
          </div>
          <div className="min-w-[130px]">
            <p className="text-custom-sm text-dark">Ngày kết thúc</p>
          </div>
          <div className="min-w-[150px]">
            <p className="text-custom-sm text-dark">Trạng thái</p>
          </div>
        </div>

        {warranties.map((w) => (
          <div
            key={w.id}
            className="items-center justify-between border-t border-gray-3 py-5 px-7.5 hidden md:flex"
          >
            <div className="min-w-[80px]">
              <p className="text-custom-sm text-red font-medium">#{w.id}</p>
            </div>
            <div className="min-w-[200px]">
              <p className="text-custom-sm text-dark">{w.product_name}</p>
            </div>
            <div className="min-w-[130px]">
              <p className="text-custom-sm text-dark">
                {new Date(w.start_date).toLocaleDateString("vi-VN")}
              </p>
            </div>
            <div className="min-w-[130px]">
              <p className="text-custom-sm text-dark">
                {new Date(w.end_date).toLocaleDateString("vi-VN")}
              </p>
            </div>
            <div className="min-w-[150px]">
              <span
                className={`inline-block text-custom-sm py-0.5 px-2.5 rounded-[30px] ${STATUS_CLASS(
                  w.days_remaining
                )}`}
              >
                {STATUS_LABEL(w.days_remaining)}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Mobile view */}
      {warranties.map((w) => (
        <div
          key={w.id}
          className="block md:hidden border-t border-gray-3 py-4.5 px-7.5"
        >
          <p className="text-custom-sm text-dark">
            <span className="font-bold pr-2">Mã BH:</span>
            <span className="text-red">#{w.id}</span>
          </p>
          <p className="text-custom-sm text-dark mt-1">
            <span className="font-bold pr-2">Sản phẩm:</span>
            {w.product_name}
          </p>
          <p className="text-custom-sm text-dark mt-1">
            <span className="font-bold pr-2">Từ ngày:</span>
            {new Date(w.start_date).toLocaleDateString("vi-VN")}
          </p>
          <p className="text-custom-sm text-dark mt-1">
            <span className="font-bold pr-2">Đến ngày:</span>
            {new Date(w.end_date).toLocaleDateString("vi-VN")}
          </p>
          <p className="text-custom-sm text-dark mt-1">
            <span className="font-bold pr-2">Trạng thái:</span>
            <span
              className={`inline-block text-custom-sm py-0.5 px-2.5 rounded-[30px] ${STATUS_CLASS(
                w.days_remaining
              )}`}
            >
              {STATUS_LABEL(w.days_remaining)}
            </span>
          </p>
        </div>
      ))}

      {totalPages > 1 && (
        <Pagination page={page} totalPages={totalPages} onPage={(p) => setPage(p)} />
      )}
    </div>
  );
};

export default Warranties;
