"use client";
import React, { useState, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { getStoredUser } from "@/services/auth.api";
import { searchCustomers, Customer } from "@/services/user.api";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function displayName(c: Customer) {
  const full = `${c.first_name} ${c.last_name}`.trim();
  return full || c.username;
}

// ─── Customer Card ─────────────────────────────────────────────────────────────

const CustomerCard = ({ customer, onCreateOrder }: { customer: Customer; onCreateOrder: () => void }) => (
  <div className="bg-white border border-gray-3 rounded-xl p-5 hover:border-blue/30 transition-colors">
    <div className="flex items-start justify-between">
      <div>
        <div className="flex items-center gap-2 mb-1">
          <span className="text-xs text-gray-400 font-mono bg-gray-1 px-2 py-0.5 rounded">
            #{customer.id}
          </span>
          <h3 className="font-semibold text-dark">{displayName(customer)}</h3>
        </div>
        <p className="text-sm text-dark-5">@{customer.username}</p>
        {customer.email && <p className="text-sm text-dark-5">{customer.email}</p>}
        {customer.phone && (
          <p className="text-sm text-dark font-medium mt-1">📞 {customer.phone}</p>
        )}
      </div>
      <button
        onClick={onCreateOrder}
        className="flex items-center gap-1.5 bg-blue text-white text-xs px-3 py-2 rounded-lg hover:bg-blue-dark transition-colors whitespace-nowrap"
      >
        🛒 Tạo đơn hàng
      </button>
    </div>
  </div>
);

// ─── Main Component ────────────────────────────────────────────────────────────

const SalerCustomerSearch = () => {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Customer[]>([]);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  React.useEffect(() => {
    const u = getStoredUser();
    if (!u || !["saler", "branch_manager", "admin"].includes(u.role)) {
      router.replace("/");
    }
  }, [router]);

  const doSearch = useCallback(async (query: string) => {
    if (!query.trim()) {
      setResults([]);
      setSearched(false);
      return;
    }
    setLoading(true);
    setSearched(true);
    try {
      const data = await searchCustomers(query.trim());
      setResults(data);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleInput = (val: string) => {
    setQ(val);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => doSearch(val), 400);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (timerRef.current) clearTimeout(timerRef.current);
    doSearch(q);
  };

  return (
    <section className="py-10 bg-gray-2 min-h-screen">
      <div className="max-w-[900px] mx-auto px-4 sm:px-8">

        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-dark">Tìm kiếm khách hàng</h1>
            <p className="text-sm text-dark-5 mt-1">
              Tìm theo tên, SĐT, email, username hoặc ID
            </p>
          </div>
          <button
            onClick={() => router.push("/saler")}
            className="text-sm text-dark-5 border border-gray-3 bg-white px-4 py-2 rounded-lg hover:bg-gray-1 transition-colors"
          >
            ← Quay lại
          </button>
        </div>

        {/* Search box */}
        <form onSubmit={handleSubmit} className="mb-6">
          <div className="flex gap-3">
            <input
              type="text"
              value={q}
              onChange={(e) => handleInput(e.target.value)}
              placeholder="Nhập tên, số điện thoại, email hoặc username..."
              className="flex-1 border border-gray-3 bg-white rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-blue"
              autoFocus
            />
            <button
              type="submit"
              className="px-5 py-3 bg-blue text-white rounded-xl text-sm font-medium hover:bg-blue-dark transition-colors"
            >
              Tìm kiếm
            </button>
          </div>
        </form>

        {/* Results */}
        {loading && (
          <p className="text-center text-dark-5 py-8">Đang tìm kiếm...</p>
        )}

        {!loading && searched && results.length === 0 && (
          <div className="text-center text-dark-5 py-12">
            <p className="text-lg mb-1">Không tìm thấy khách hàng nào</p>
            <p className="text-sm">Thử tìm với từ khóa khác</p>
          </div>
        )}

        {!loading && results.length > 0 && (
          <div className="space-y-3">
            <p className="text-sm text-dark-5 mb-3">
              Tìm thấy <span className="font-medium text-dark">{results.length}</span> khách hàng
            </p>
            {results.map((c) => (
              <CustomerCard
                key={c.id}
                customer={c}
                onCreateOrder={() => router.push("/saler/order/create")}
              />
            ))}
          </div>
        )}

        {!searched && !loading && (
          <div className="text-center text-dark-5 py-16">
            <p className="text-4xl mb-3">🔍</p>
            <p className="text-sm">Nhập tên hoặc số điện thoại để tìm khách hàng</p>
          </div>
        )}
      </div>
    </section>
  );
};

export default SalerCustomerSearch;
