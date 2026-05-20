"use client";
import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { getStoredUser } from "@/services/auth.api";
import { fetchWarranties, Warranty } from "@/services/warranty.api";

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString("vi-VN", {
    day: "2-digit", month: "2-digit", year: "numeric",
  });
}

const CustomerWarrantyPage = () => {
  const router = useRouter();
  const [warranties, setWarranties] = useState<Warranty[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const u = getStoredUser();
    if (!u || u.role !== "customer") {
      router.replace("/");
      return;
    }
    setLoading(true);
    fetchWarranties()
      .then(setWarranties)
      .catch(() => setWarranties([]))
      .finally(() => setLoading(false));
  }, [router]);

  const active = warranties.filter((w) => w.active);
  const expired = warranties.filter((w) => !w.active);

  return (
    <section className="py-12 bg-gray-2 min-h-screen">
      <div className="max-w-[900px] mx-auto px-4 sm:px-8">
        <h1 className="text-2xl font-bold text-dark mb-8">Bảo hành sản phẩm</h1>

        {loading && <p className="text-gray-400 text-sm">Đang tải...</p>}

        {/* Active warranties */}
        <div className="mb-8">
          <h2 className="text-lg font-semibold text-dark mb-3 flex items-center gap-2">
            <span className="inline-block w-2.5 h-2.5 rounded-full bg-green-500"></span>
            Còn hiệu lực ({active.length})
          </h2>
          {active.length === 0 && !loading && (
            <div className="bg-white rounded-xl border border-gray-3 p-8 text-center text-gray-400 text-sm">
              Không có sản phẩm nào còn bảo hành
            </div>
          )}
          <div className="grid gap-3">
            {active.map((w) => (
              <WarrantyCard key={w.id} warranty={w} />
            ))}
          </div>
        </div>

        {/* Expired warranties */}
        {expired.length > 0 && (
          <div>
            <h2 className="text-lg font-semibold text-dark mb-3 flex items-center gap-2">
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-gray-400"></span>
              Hết hạn ({expired.length})
            </h2>
            <div className="grid gap-3 opacity-70">
              {expired.map((w) => (
                <WarrantyCard key={w.id} warranty={w} />
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

const WarrantyCard = ({ warranty: w }: { warranty: Warranty }) => {
  const daysNum = typeof w.days_remaining === "string" ? parseInt(w.days_remaining) : w.days_remaining;
  const urgency = w.active && daysNum <= 30;

  return (
    <div className={`bg-white rounded-xl border p-5 flex items-start justify-between gap-4 ${urgency ? "border-orange-300" : "border-gray-3"}`}>
      <div className="flex-1">
        <h3 className="font-semibold text-dark mb-1">{w.product_name}</h3>
        <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-gray-500">
          <span>
            {w.order ? `Đơn hàng #${w.order}` : w.repair_ticket ? `Phiếu sửa #${w.repair_ticket}` : ""}
          </span>
          <span>Bắt đầu: {fmtDate(w.start_date)}</span>
          <span>Kết thúc: {fmtDate(w.end_date)}</span>
        </div>
      </div>
      <div className="text-right flex-shrink-0">
        {w.active ? (
          <>
            <span className={`inline-block px-3 py-1 rounded-full text-xs font-medium mb-1 ${urgency ? "text-orange-700 bg-orange-50" : "text-green-700 bg-green-50"}`}>
              Còn hiệu lực
            </span>
            <p className={`text-xs font-medium ${urgency ? "text-orange-600" : "text-green-600"}`}>
              {w.days_remaining} ngày
            </p>
          </>
        ) : (
          <span className="inline-block px-3 py-1 rounded-full text-xs font-medium text-gray-500 bg-gray-100">
            Hết hạn
          </span>
        )}
      </div>
    </div>
  );
};

export default CustomerWarrantyPage;
