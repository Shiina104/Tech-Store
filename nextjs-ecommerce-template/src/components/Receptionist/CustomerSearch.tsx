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

const CustomerCard = ({ customer }: { customer: Customer }) => {
  const router = useRouter();

  return (
    <div className="bg-white border border-gray-3 rounded-xl p-5 hover:border-blue/30 transition-colors">
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs text-gray-400 font-mono bg-gray-1 px-2 py-0.5 rounded">#{customer.id}</span>
            <h3 className="font-semibold text-dark">{displayName(customer)}</h3>
          </div>
          <p className="text-sm text-gray-500">@{customer.username}</p>
          {customer.email && <p className="text-sm text-gray-500">{customer.email}</p>}
          {customer.phone && (
            <p className="text-sm text-dark font-medium mt-1">📞 {customer.phone}</p>
          )}
        </div>
        <button
          onClick={() => router.push(`/receptionist/repair/create?customer=${customer.id}`)}
          className="flex items-center gap-1.5 bg-blue text-white text-xs px-3 py-2 rounded-lg hover:bg-blue-dark"
        >
          🔧 Tạo phiếu sửa
        </button>
      </div>
    </div>
  );
};

// ─── Main Component ────────────────────────────────────────────────────────────

const ReceptionistCustomerSearch = () => {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Customer[]>([]);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  React.useEffect(() => {
    const u = getStoredUser();
    if (!u || !["receptionist", "branch_manager", "admin"].includes(u.role)) {
      router.replace("/");
    }
  }, [router]);

  const doSearch = useCallback(async (query: string) => {
    if (!query.trim()) { setResults([]); setSearched(false); return; }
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
            <p className="text-sm text-gray-500 mt-1">Tìm theo tên, SĐT, email, username hoặc ID</p>
          </div>
          <button
            onClick={() => router.push("/receptionist")}
            className="text-sm text-blue hover:underline"
          >
            ← Quay về Trang Lễ Tân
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
              autoFocus
              className="flex-1 border border-gray-3 rounded-xl px-4 py-3 text-sm text-dark bg-white focus:outline-none focus:border-blue shadow-sm"
            />
            <button
              type="submit"
              disabled={loading}
              className="bg-blue text-white px-6 py-3 rounded-xl font-medium hover:bg-blue-dark disabled:opacity-60 text-sm"
            >
              {loading ? "Đang tìm..." : "Tìm kiếm"}
            </button>
          </div>
        </form>

        {/* Results */}
        {searched && !loading && results.length === 0 && (
          <div className="text-center py-16 text-gray-400">
            <p className="text-4xl mb-3">🔍</p>
            <p>Không tìm thấy khách hàng nào khớp với &ldquo;{q}&rdquo;</p>
          </div>
        )}

        {!searched && (
          <div className="text-center py-16 text-gray-400">
            <p className="text-4xl mb-3">👤</p>
            <p>Nhập từ khóa để tìm kiếm khách hàng</p>
          </div>
        )}

        <div className="space-y-4">
          {results.map((c) => (
            <CustomerCard
              key={c.id}
              customer={c}
            />
          ))}
        </div>
      </div>
    </section>
  );
};

export default ReceptionistCustomerSearch;
