"use client";
import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { getStoredUser } from "@/services/auth.api";
import { Customer, getCustomerById } from "@/services/user.api";
import {
  fetchCustomerPurchases,
  createRepairTicket,
  CustomerPurchase,
  CreateRepairPayload,
} from "@/services/repair.api";
import CustomerSearchInput from "@/components/Customer/CustomerSearchInput";


// ─── Main Component ────────────────────────────────────────────────────────────

type Props = {
  prefillName?: string;
  prefillPhone?: string;
  prefillCustomerId?: number;
};

const CreateRepairPage = ({ prefillName = "", prefillPhone = "", prefillCustomerId }: Props) => {
  const router = useRouter();
  const [form, setForm] = useState<CreateRepairPayload>({
    customer_name: prefillName,
    customer_phone: prefillPhone,
  });
  const [purchases, setPurchases] = useState<CustomerPurchase[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [loadingPurchases, setLoadingPurchases] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const u = getStoredUser();
    if (!u || !["receptionist", "branch_manager", "admin"].includes(u.role)) {
      router.replace("/");
    }
  }, [router]);

  // Auto-load customer + purchases when navigated from CustomerSearch
  useEffect(() => {
    if (!prefillCustomerId) return;
    let cancelled = false;
    setLoadingPurchases(true);
    getCustomerById(prefillCustomerId)
      .then(async (c) => {
        if (cancelled) return;
        const full = `${c.first_name} ${c.last_name}`.trim() || c.username;
        setSelectedCustomer(c);
        setForm((f) => ({
          ...f,
          customer: c.id,
          customer_name: full,
          customer_phone: c.phone ?? f.customer_phone,
        }));
        try {
          const data = await fetchCustomerPurchases(c.id);
          if (!cancelled) setPurchases(data);
        } catch {
          if (!cancelled) setPurchases([]);
        } finally {
          if (!cancelled) setLoadingPurchases(false);
        }
      })
      .catch(() => { if (!cancelled) setLoadingPurchases(false); });
    return () => { cancelled = true; };
  }, [prefillCustomerId]);

  const handleSelectCustomer = async (c: Customer) => {
    const full = `${c.first_name} ${c.last_name}`.trim() || c.username;
    setSelectedCustomer(c);
    setForm((f) => ({
      ...f,
      customer: c.id,
      customer_name: full,
      customer_phone: c.phone ?? f.customer_phone,
    }));
    setLoadingPurchases(true);
    try {
      const data = await fetchCustomerPurchases(c.id);
      setPurchases(data);
    } catch {
      setPurchases([]);
    } finally {
      setLoadingPurchases(false);
    }
  };

  const handleDeselect = () => {
    setSelectedCustomer(null);
    setPurchases([]);
    setForm((f) => ({ ...f, customer: undefined, customer_name: "", customer_phone: "" }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const ticket = await createRepairTicket(form);
      router.push(`/receptionist/repair/${ticket.id}`);
    } catch (err: unknown) {
      const e = err as { response?: { data?: unknown } };
      setError(JSON.stringify(e?.response?.data ?? "Lỗi tạo phiếu"));
      setLoading(false);
    }
  };

  return (
    <section className="py-12 bg-gray-2 min-h-screen">
      <div className="max-w-[680px] mx-auto px-4 sm:px-8">

        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-2xl font-bold text-dark">Tạo phiếu sửa chữa</h1>
          <button
            onClick={() => router.push("/receptionist")}
            className="text-sm text-dark-5 border border-gray-3 bg-white px-4 py-2 rounded-lg hover:bg-gray-1 transition-colors"
          >
            ← Quay lại
          </button>
        </div>

        <div className="bg-white rounded-xl border border-gray-3 p-6">
          {error && (
            <div className="mb-4 text-sm text-red bg-red-light-6 border border-red/20 rounded-lg px-4 py-3">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">

            {/* Customer search */}
            <div className="space-y-3">
              <label className="block text-sm font-medium text-dark">Khách hàng</label>
              {/* Selected customer badge */}
              {selectedCustomer ? (
                <div className="flex items-center gap-2 bg-blue/5 border border-blue/20 rounded-lg px-3 py-2.5 text-sm">
                  <span className="text-blue font-medium">✓ #{selectedCustomer.id}</span>
                  <span className="text-dark">
                    {`${selectedCustomer.first_name} ${selectedCustomer.last_name}`.trim() || selectedCustomer.username}
                  </span>
                  {selectedCustomer.phone && (
                    <span className="text-dark-5 text-xs">• {selectedCustomer.phone}</span>
                  )}
                  <button
                    type="button"
                    onClick={handleDeselect}
                    className="ml-auto text-dark-5 hover:text-red text-xs"
                  >
                    ✕ Bỏ chọn
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  <CustomerSearchInput
                    onSelect={handleSelectCustomer}
                    initialName={prefillName}
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-dark-5 mb-1">
                        Tên khách <span className="text-dark-5">(nếu không có tài khoản)</span>
                      </label>
                      <input
                        type="text"
                        placeholder="Họ và tên"
                        value={form.customer_name ?? ""}
                        onChange={(e) => setForm((f) => ({ ...f, customer_name: e.target.value }))}
                        className="w-full border border-gray-3 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-blue"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-dark-5 mb-1">Số điện thoại</label>
                      <input
                        type="text"
                        placeholder="0xxxxxxxxx"
                        value={form.customer_phone ?? ""}
                        onChange={(e) => setForm((f) => ({ ...f, customer_phone: e.target.value }))}
                        className="w-full border border-gray-3 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-blue"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Product from purchase history */}
            {loadingPurchases && (
              <p className="text-xs text-dark-5">Đang tải lịch sử mua hàng...</p>
            )}
            {purchases.length > 0 && (
              <div>
                <label className="block text-sm font-medium text-dark mb-1.5">
                  Sản phẩm từ lịch sử mua
                </label>
                <select
                  className="w-full border border-gray-3 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-blue"
                  onChange={(e) =>
                    setForm((f) => ({ ...f, product: parseInt(e.target.value) || undefined }))
                  }
                  defaultValue=""
                >
                  <option value="">-- Chọn sản phẩm (nếu có) --</option>
                  {purchases.map((p, i) => (
                    <option key={`${p.product_id}-${i}`} value={p.product_id}>
                      {p.product_name} —{" "}
                      {p.warranty_active
                        ? `Bảo hành còn hạn${p.warranty_end_date ? ` (${new Date(p.warranty_end_date).toLocaleDateString("vi-VN")})` : ""}`
                        : "Hết bảo hành"}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Device description */}
            <div>
              <label className="block text-sm font-medium text-dark mb-1.5">Mô tả thiết bị</label>
              <input
                type="text"
                placeholder="Tên / mô tả thiết bị mang đến"
                value={form.product_description ?? ""}
                onChange={(e) => setForm((f) => ({ ...f, product_description: e.target.value }))}
                className="w-full border border-gray-3 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-blue"
              />
            </div>

            {/* Issue description */}
            <div>
              <label className="block text-sm font-medium text-dark mb-1.5">Mô tả lỗi</label>
              <textarea
                rows={4}
                placeholder="Khách mô tả vấn đề..."
                value={form.issue_description ?? ""}
                onChange={(e) => setForm((f) => ({ ...f, issue_description: e.target.value }))}
                className="w-full border border-gray-3 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-blue resize-none"
              />
            </div>

            {/* Estimated cost */}
            <div>
              <label className="block text-sm font-medium text-dark mb-1.5">
                Chi phí ước tính (VNĐ)
              </label>
              <input
                type="number"
                placeholder="0"
                min={0}
                value={form.estimated_cost ?? ""}
                onChange={(e) => setForm((f) => ({ ...f, estimated_cost: e.target.value }))}
                className="w-full border border-gray-3 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-blue"
              />
            </div>

            {/* Actions */}
            <div className="flex gap-3 pt-2">
              <button
                type="submit"
                disabled={loading}
                className="flex-1 bg-blue text-white py-3 rounded-lg font-medium hover:bg-blue-dark disabled:opacity-60 transition-colors"
              >
                {loading ? "Đang tạo phiếu..." : "Tạo phiếu sửa chữa"}
              </button>
              <button
                type="button"
                onClick={() => router.push("/receptionist")}
                className="flex-1 border border-gray-3 py-3 rounded-lg text-dark hover:bg-gray-1 transition-colors"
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

export default CreateRepairPage;
