"use client";

import { useState, useEffect, useCallback, forwardRef, useImperativeHandle } from "react";
import { useRouter } from "next/navigation";
import { getStoredUser } from "@/services/auth.api";
import {
  fetchQueueTickets,
  callNextQueue,
  callQueueTicket,
  startServingTicket,
  completeQueueTicket,
  cancelQueueTicket,
  QueueTicket,
} from "@/services/queue.api";
import {
  QUEUE_STATUS,
  QUEUE_STATUS_CLASS,
  fmtTime,
  waitMins,
} from "./helpers";

const QUEUE_PAGE_SIZE = 10;

const QueueTab = forwardRef<{ refresh: () => void }>(function QueueTab(_, ref) {
  const router = useRouter();
  const [activeTickets, setActiveTickets] = useState<QueueTicket[]>([]);
  const [activeLoading, setActiveLoading] = useState(false);
  const [callingNext, setCallingNext] = useState(false);
  const [queuePage, setQueuePage] = useState(1);
  const [msg, setMsg] = useState("");
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);

  useEffect(() => {
    const u = getStoredUser();
    if (u) setCurrentUserId(u.id);
  }, []);

  const loadActive = useCallback(async () => {
    setActiveLoading(true);
    try {
      const data = await fetchQueueTickets({ status: "waiting,calling,serving" });
      setActiveTickets(data);
      setQueuePage(1);
    } finally {
      setActiveLoading(false);
    }
  }, []);

  useEffect(() => { loadActive(); }, [loadActive]);

  useImperativeHandle(ref, () => ({ refresh: loadActive }), [loadActive]);

  const handleCallNext = async () => {
    setCallingNext(true);
    setMsg("");
    try {
      const t = await callNextQueue();
      setMsg(`Đang gọi số ${t.queue_number} — ${t.customer_display_name}`);
      loadActive();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { error?: string } } };
      setMsg(e?.response?.data?.error ?? "Không có ai trong hàng chờ");
    } finally {
      setCallingNext(false);
    }
  };

  const handleCall = async (id: number) => {
    try {
      const t = await callQueueTicket(id);
      setMsg(`Đang gọi số ${t.queue_number} — ${t.customer_display_name}`);
      loadActive();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { error?: string } } };
      setMsg(e?.response?.data?.error ?? "Không thể gọi số này");
    }
  };

  const handleStartServing = async (id: number) => {
    try {
      await startServingTicket(id);
      loadActive();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { error?: string } } };
      setMsg(e?.response?.data?.error ?? "Không thể bắt đầu phục vụ");
    }
  };

  const handleComplete = async (id: number) => {
    try {
      await completeQueueTicket(id);
      loadActive();
    } catch { /* ignore */ }
  };

  const handleCancel = async (id: number) => {
    try {
      await cancelQueueTicket(id);
      loadActive();
    } catch { /* ignore */ }
  };

  const handleOpenRepair = (t: QueueTicket) => {
    const params = new URLSearchParams();
    if (t.customer_id) {params.set("customer", t.customer_id.toString());}
    if (t.customer_display_name) params.set("name", t.customer_display_name);
    if (t.customer_phone) params.set("phone", t.customer_phone);
    router.push(`/receptionist/repair/create?${params.toString()}`);
  };

  const waitingTickets = activeTickets.filter((t) => t.status === "waiting");
  const processingTickets = activeTickets.filter(
    (t) => (t.status === "calling" || t.status === "serving") && t.receptionist === currentUserId
  );

  const queueStart = (queuePage - 1) * QUEUE_PAGE_SIZE;
  const queuePageItems = waitingTickets.slice(queueStart, queueStart + QUEUE_PAGE_SIZE);
  const queueTotalPages = Math.ceil(waitingTickets.length / QUEUE_PAGE_SIZE);

  return (
    <div>
      <div className="flex items-center justify-between mb-5">
        <div>
          <h2 className="text-xl font-bold text-dark">Hàng chờ hôm nay</h2>
          <p className="text-sm text-gray-500 mt-0.5">
            {waitingTickets.length} đang chờ · {processingTickets.length} đang xử lý
          </p>
        </div>
        <button
          onClick={handleCallNext}
          disabled={callingNext}
          className="flex items-center gap-2 bg-blue text-white px-4 py-2 rounded-lg font-medium hover:bg-blue-dark disabled:opacity-60 transition-colors"
        >
          📢 Gọi số tiếp theo
        </button>
      </div>
      <div>

        {msg && <p className="mb-3 text-sm text-blue bg-blue/10 px-4 py-2 rounded-md">{msg}</p>}
        {activeLoading && <p className="text-gray-400 text-sm">Đang tải...</p>}

        {waitingTickets.length === 0 && !activeLoading && processingTickets.length === 0 && (
          <p className="text-gray-400 text-sm text-center py-8">Không có ai đang chờ</p>
        )}

        {/* Danh sách chờ */}
        {waitingTickets.length > 0 && (
          <div className="mb-6">
            <div className="overflow-x-auto rounded-xl border border-gray-3">
              <table className="w-full text-sm">
                <thead className="bg-gray-1 text-dark font-medium">
                  <tr>
                    <th className="px-4 py-3 text-left">Số</th>
                    <th className="px-4 py-3 text-left">Khách hàng</th>
                    <th className="px-4 py-3 text-left">SĐT</th>
                    <th className="px-4 py-3 text-left">Đợi</th>
                    <th className="px-4 py-3 text-left">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-3">
                  {queuePageItems.map((t) => (
                    <tr key={t.id} className="hover:bg-gray-1/50">
                      <td className="px-4 py-3 font-bold text-blue text-lg">#{t.queue_number}</td>
                      <td className="px-4 py-3">{t.customer_display_name}</td>
                      <td className="px-4 py-3 text-gray-500">{t.customer_phone ?? "—"}</td>
                      <td className="px-4 py-3 text-gray-500">{waitMins(t.created_at)} phút</td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() => handleCall(t.id)}
                          className="text-xs bg-blue-50 text-blue-700 border border-blue-200 px-3 py-1.5 rounded hover:bg-blue-100 font-medium"
                        >
                          📞 Gọi số
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between mt-3 text-sm text-gray-500">
              <span>{queueStart + 1}–{Math.min(queueStart + QUEUE_PAGE_SIZE, waitingTickets.length)} / {waitingTickets.length} người chờ</span>
              {queueTotalPages > 1 && (
                <div className="flex gap-2">
                  <button
                    onClick={() => setQueuePage((p) => Math.max(1, p - 1))}
                    disabled={queuePage === 1}
                    className="px-3 py-1 rounded border border-gray-3 hover:bg-gray-1 disabled:opacity-40"
                  >
                    ← Trước
                  </button>
                  {Array.from({ length: queueTotalPages }, (_, i) => i + 1).map((p) => (
                    <button
                      key={p}
                      onClick={() => setQueuePage(p)}
                      className={`px-3 py-1 rounded border transition-colors ${
                        p === queuePage ? "bg-blue text-white border-blue" : "border-gray-3 hover:bg-gray-1"
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                  <button
                    onClick={() => setQueuePage((p) => Math.min(queueTotalPages, p + 1))}
                    disabled={queuePage === queueTotalPages}
                    className="px-3 py-1 rounded border border-gray-3 hover:bg-gray-1 disabled:opacity-40"
                  >
                    Sau →
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Đang xử lý */}
        {processingTickets.length > 0 && (
          <div className="mb-6">
            <h3 className="text-sm font-semibold text-dark mb-3">🟡 Đang xử lý ({processingTickets.length})</h3>
            <div className="space-y-3">
              {processingTickets.map((t) => (
                <div key={t.id} className="border border-yellow-200 bg-yellow-50/40 rounded-xl p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-3 mb-1">
                        <span className="text-3xl font-black text-blue">#{t.queue_number}</span>
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${QUEUE_STATUS_CLASS[t.status]}`}>
                          {QUEUE_STATUS[t.status]}
                        </span>
                      </div>
                      <p className="text-sm font-medium text-dark">{t.customer_display_name}</p>
                      {t.customer_phone && <p className="text-sm text-gray-500">📞 {t.customer_phone}</p>}
                      <p className="text-xs text-gray-400 mt-1">
                        Gọi lúc: {t.call_time ? fmtTime(t.call_time) : "—"}
                      </p>
                    </div>
                    <div className="flex flex-col gap-2 items-end shrink-0">
                      {t.status === "calling" && (
                        <>
                          <button
                            onClick={() => handleStartServing(t.id)}
                            className="text-xs bg-blue-50 text-blue-700 border border-blue-200 px-3 py-1.5 rounded-md hover:bg-blue-100 whitespace-nowrap font-medium"
                          >
                            ▶ Bắt đầu
                          </button>
                          <button
                            onClick={() => handleCancel(t.id)}
                            className="text-xs bg-red-50 text-red-700 border border-red-200 px-3 py-1.5 rounded-md hover:bg-red-100 whitespace-nowrap"
                          >
                            ❌ Hủy
                          </button>
                        </>
                      )}
                      {t.status === "serving" && (
                        <>
                          <button
                            onClick={() => handleOpenRepair(t)}
                            className="text-xs bg-purple-50 text-purple-700 border border-purple-200 px-3 py-1.5 rounded-md hover:bg-purple-100 whitespace-nowrap"
                          >
                            🔧 Tạo phiếu sửa
                          </button>
                          <button
                            onClick={() => handleComplete(t.id)}
                            className="text-xs bg-green-50 text-green-700 border border-green-200 px-3 py-1.5 rounded-md hover:bg-green-100 whitespace-nowrap"
                          >
                            ✓ Hoàn thành
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
});

export default QueueTab;
