"use client";
import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { getStoredUser } from "@/services/auth.api";
import { fetchBranches, fetchQueueTickets, takeQueueNumber, cancelQueueTicket, Branch, QueueTicket } from "@/services/queue.api";

const QUEUE_STATUS: Record<string, string> = {
  waiting: "Đang chờ",
  calling: "Đang gọi",
  completed: "Hoàn thành",
  cancelled: "Đã hủy",
};
const QUEUE_STATUS_CLASS: Record<string, string> = {
  waiting: "text-yellow-600 bg-yellow-50",
  calling: "text-blue-600 bg-blue-50",
  completed: "text-green-600 bg-green-50",
  cancelled: "text-gray-500 bg-gray-100",
};

function fmtDateTime(iso: string) {
  return new Date(iso).toLocaleString("vi-VN", {
    day: "2-digit", month: "2-digit", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
}

const CustomerQueuePage = () => {
  const router = useRouter();
  const [tickets, setTickets] = useState<QueueTicket[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [selectedBranch, setSelectedBranch] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [taking, setTaking] = useState(false);
  const [latestTicket, setLatestTicket] = useState<QueueTicket | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchQueueTickets();
      setTickets(data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const u = getStoredUser();
    if (!u || u.role !== "customer") {
      router.replace("/");
      return;
    }
    fetchBranches().then((b) => {
      setBranches(b);
      if (b.length === 1) setSelectedBranch(b[0].id);
    });
    load();
  }, [router, load]);

  const handleTake = async () => {
    if (!selectedBranch) {
      setError("Vui lòng chọn chi nhánh trước khi lấy số");
      return;
    }
    setTaking(true);
    setError("");
    try {
      const t = await takeQueueNumber(selectedBranch);
      setLatestTicket(t);
      load();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { error?: string; branch?: string[] } } };
      setError(
        e?.response?.data?.error ??
        e?.response?.data?.branch?.[0] ??
        "Không thể lấy số, vui lòng thử lại"
      );
    } finally {
      setTaking(false);
    }
  };

  const handleCancel = async (id: number) => {
    try {
      await cancelQueueTicket(id);
      setLatestTicket(null);
      load();
    } catch { /* ignore */ }
  };

  const activeTicket = tickets.find((t) => t.status === "waiting" || t.status === "calling");

  return (
    <section className="py-12 bg-gray-2 min-h-screen">
      <div className="max-w-[760px] mx-auto px-4 sm:px-8">
        <h1 className="text-2xl font-bold text-dark mb-8 text-center">Lấy số thứ tự</h1>

        {/* Take number card */}
        <div className="bg-white rounded-2xl border border-gray-3 p-8 mb-8 text-center shadow-sm">
          {activeTicket ? (
            <div>
              <p className="text-gray-500 mb-2 text-sm">Bạn đang có số:</p>
              <div className="text-7xl font-black text-blue mb-4">#{activeTicket.queue_number}</div>
              <span className={`inline-block px-4 py-1.5 rounded-full text-sm font-medium mb-4 ${QUEUE_STATUS_CLASS[activeTicket.status]}`}>
                {QUEUE_STATUS[activeTicket.status]}
              </span>
              <p className="text-gray-400 text-xs mb-6">Lấy lúc: {fmtDateTime(activeTicket.created_at)}</p>
              {activeTicket.status === "waiting" && (
                <button
                  onClick={() => handleCancel(activeTicket.id)}
                  className="text-sm text-red-600 border border-red-200 px-4 py-2 rounded-lg hover:bg-red-50"
                >
                  Hủy số
                </button>
              )}
            </div>
          ) : (
            <div>
              {latestTicket ? (
                <div className="mb-6">
                  <p className="text-green-600 font-medium text-sm mb-1">Đã lấy số thành công!</p>
                  <div className="text-7xl font-black text-blue">#{latestTicket.queue_number}</div>
                </div>
              ) : (
                <p className="text-gray-400 text-sm mb-6">Bạn chưa có số thứ tự hôm nay</p>
              )}
              {branches.length > 1 && (
                <div className="mb-4 text-left">
                  <label className="block text-sm font-medium text-dark mb-1">Chọn chi nhánh</label>
                  <select
                    className="w-full border border-gray-3 rounded-lg px-3 py-2 text-sm text-dark bg-white focus:outline-none focus:border-blue"
                    value={selectedBranch ?? ""}
                    onChange={(e) => setSelectedBranch(Number(e.target.value))}
                  >
                    <option value="">-- Chọn chi nhánh --</option>
                    {branches.map((b) => (
                      <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                  </select>
                </div>
              )}
              {error && <p className="text-red-500 text-sm mb-4">{error}</p>}
              <button
                onClick={handleTake}
                disabled={taking || (branches.length > 1 && !selectedBranch)}
                className="bg-blue text-white px-10 py-4 rounded-xl text-lg font-bold hover:bg-blue-dark disabled:opacity-60 shadow-md hover:shadow-lg transition-all"
              >
                {taking ? "Đang lấy số..." : "🎫 Lấy số thứ tự"}
              </button>
            </div>
          )}
        </div>

        {/* Queue history */}
        <div className="bg-white rounded-2xl border border-gray-3 p-6">
          <h2 className="font-semibold text-dark text-lg mb-4">Lịch sử lấy số</h2>
          {loading && <p className="text-gray-400 text-sm">Đang tải...</p>}
          {tickets.length === 0 && !loading && (
            <p className="text-gray-400 text-sm text-center py-6">Chưa có lịch sử</p>
          )}
          <div className="space-y-3">
            {tickets.map((t) => (
              <div key={t.id} className="flex items-center justify-between border border-gray-2 rounded-lg px-4 py-3">
                <div className="flex items-center gap-4">
                  <span className="text-2xl font-black text-blue">#{t.queue_number}</span>
                  <div>
                    <p className="text-xs text-gray-400">{fmtDateTime(t.created_at)}</p>
                    {t.branch_name && <p className="text-xs text-gray-400">Chi nhánh: {t.branch_name}</p>}
                  </div>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-medium ${QUEUE_STATUS_CLASS[t.status]}`}>
                  {QUEUE_STATUS[t.status]}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default CustomerQueuePage;
