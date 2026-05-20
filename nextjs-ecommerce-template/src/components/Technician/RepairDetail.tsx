"use client";
import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { getStoredUser } from "@/services/auth.api";
import {
  fetchRepairTicketById,
  completeRepairTicket,
  markRepairRepaired,
  patchRepairTicket,
  addRepairStep,
  completeWorkLog,
  RepairTicket,
  WorkLog,
} from "@/services/repair.api";
import apiClient from "@/services/api.client";

const REPAIR_STATUS: Record<string, string> = {
  reception: "Tiếp nhận",
  repairing: "Đang sửa",
  repaired: "Đã sửa xong",
  completed: "Hoàn thành",
  cancelled: "Đã hủy",
};
const REPAIR_STATUS_CLASS: Record<string, string> = {
  reception: "text-yellow-600 bg-yellow-50",
  repairing: "text-blue-600 bg-blue-50",
  repaired: "text-green-600 bg-green-50",
  completed: "text-green-700 bg-green-100",
  cancelled: "text-gray-500 bg-gray-100",
};
const PAYMENT_LABELS: Record<string, string> = {
  unpaid: "Chưa thanh toán",
  paid: "Đã thanh toán",
  cancelled: "Đã hủy",
};

function fmtDateTime(iso: string) {
  return new Date(iso).toLocaleString("vi-VN", {
    day: "2-digit", month: "2-digit", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
}

// ─── Product search for step form ────────────────────────────────────────────

type ProductOption = { id: number; name: string; selling_price: string };

const ProductSearchInput = ({
  onSelect,
}: {
  onSelect: (p: ProductOption) => void;
}) => {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<ProductOption[]>([]);
  const [searching, setSearching] = useState(false);

  const search = async (query: string) => {
    if (!query.trim()) { setResults([]); return; }
    setSearching(true);
    try {
      const res = await apiClient.get("/products/", { params: { q: query } });
      const items = Array.isArray(res.data) ? res.data : (res.data?.results ?? []);
      setResults(items.slice(0, 10));
    } finally {
      setSearching(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(() => search(q), 350);
    return () => clearTimeout(t);
  }, [q]);

  return (
    <div className="relative">
      <input
        type="text"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Tìm sản phẩm theo tên..."
        className="w-full border border-gray-3 rounded-md px-3 py-2 text-sm"
      />
      {searching && <p className="text-xs text-gray-400 mt-1">Đang tìm...</p>}
      {results.length > 0 && (
        <ul className="absolute z-20 w-full bg-white border border-gray-3 rounded-lg shadow-lg mt-1 max-h-48 overflow-y-auto">
          {results.map((p) => (
            <li
              key={p.id}
              className="px-3 py-2 text-sm hover:bg-gray-1 cursor-pointer flex justify-between"
              onClick={() => { onSelect(p); setQ(""); setResults([]); }}
            >
              <span>{p.name}</span>
              <span className="text-gray-400">{Number(p.selling_price).toLocaleString("vi-VN")}đ</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

// ─── Add Step Form ────────────────────────────────────────────────────────────

type UsedPart = { product_id: number; product_name: string; quantity: number };

const AddStepForm = ({
  workLogId,
  onAdded,
}: {
  workLogId: number;
  onAdded: () => void;
}) => {
  const [description, setDescription] = useState("");
  const [deviceStatus, setDeviceStatus] = useState("");
  const [parts, setParts] = useState<UsedPart[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const addPart = (p: ProductOption) => {
    if (parts.find((x) => x.product_id === p.id)) return;
    setParts((prev) => [...prev, { product_id: p.id, product_name: p.name, quantity: 1 }]);
  };

  const removePart = (id: number) => setParts((prev) => prev.filter((p) => p.product_id !== id));
  const updateQty = (id: number, qty: number) =>
    setParts((prev) => prev.map((p) => (p.product_id === id ? { ...p, quantity: qty } : p)));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim()) { setError("Vui lòng nhập mô tả bước sửa"); return; }
    setSubmitting(true);
    setError("");
    try {
      await addRepairStep(workLogId, {
        step_description: description,
        device_status: deviceStatus,
        used_parts: parts.map((p) => ({ product_id: p.product_id, quantity: p.quantity })),
      });
      setDescription("");
      setDeviceStatus("");
      setParts([]);
      onAdded();
    } catch {
      setError("Lỗi khi thêm bước sửa, vui lòng thử lại");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-gray-1 rounded-xl p-4 space-y-3 border border-gray-3">
      <h4 className="font-medium text-dark text-sm">Thêm bước sửa mới</h4>
      {error && <p className="text-red-500 text-xs">{error}</p>}

      <div>
        <label className="text-xs font-medium text-gray-500 mb-1 block">Mô tả bước sửa *</label>
        <textarea
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Ví dụ: Thay màn hình, vệ sinh bo mạch..."
          className="w-full border border-gray-3 rounded-md px-3 py-2 text-sm bg-white"
        />
      </div>

      <div>
        <label className="text-xs font-medium text-gray-500 mb-1 block">Tình trạng thiết bị sau bước</label>
        <input
          type="text"
          value={deviceStatus}
          onChange={(e) => setDeviceStatus(e.target.value)}
          placeholder="Ví dụ: Đã khởi động được, còn lỗi camera..."
          className="w-full border border-gray-3 rounded-md px-3 py-2 text-sm bg-white"
        />
      </div>

      <div>
        <label className="text-xs font-medium text-gray-500 mb-1 block">Linh kiện sử dụng</label>
        <ProductSearchInput onSelect={addPart} />
        {parts.length > 0 && (
          <div className="mt-2 space-y-2">
            {parts.map((p) => (
              <div key={p.product_id} className="flex items-center gap-2 bg-white border border-gray-3 rounded-md px-3 py-2">
                <span className="flex-1 text-sm text-dark">{p.product_name}</span>
                <label className="text-xs text-gray-400">SL:</label>
                <input
                  type="number"
                  min={1}
                  value={p.quantity}
                  onChange={(e) => updateQty(p.product_id, parseInt(e.target.value) || 1)}
                  className="w-14 border border-gray-3 rounded px-2 py-1 text-sm text-center"
                />
                <button
                  type="button"
                  onClick={() => removePart(p.product_id)}
                  className="text-red-400 hover:text-red-600 text-sm"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="w-full bg-blue text-white py-2 rounded-lg text-sm font-medium hover:bg-blue-dark disabled:opacity-60"
      >
        {submitting ? "Đang lưu..." : "+ Thêm bước sửa"}
      </button>
    </form>
  );
};

// ─── WorkLog section ──────────────────────────────────────────────────────────

const WorkLogSection = ({
  log,
  isMyLog,
  onRefresh,
}: {
  log: WorkLog;
  isMyLog: boolean;
  onRefresh: () => void;
}) => {
  const [completing, setCompleting] = useState(false);
  const [showForm, setShowForm] = useState(false);

  const handleComplete = async () => {
    setCompleting(true);
    try {
      await completeWorkLog(log.id);
      onRefresh();
    } finally {
      setCompleting(false);
    }
  };

  return (
    <div className="border border-gray-3 rounded-xl p-5 bg-white">
      <div className="flex items-center justify-between mb-4">
        <div>
          <p className="font-semibold text-dark">KTV: {log.technician_name}</p>
          <p className="text-xs text-gray-400">
            Bắt đầu: {fmtDateTime(log.start_date)}
            {log.end_date && ` · Kết thúc: ${fmtDateTime(log.end_date)}`}
            {log.duration && ` · ${log.duration}`}
          </p>
        </div>
        <span className={`px-2 py-1 rounded-full text-xs font-medium ${log.end_date ? "text-green-600 bg-green-50" : "text-blue-600 bg-blue-50"}`}>
          {log.end_date ? "Đã hoàn thành" : "Đang làm"}
        </span>
      </div>

      {/* Steps */}
      {log.steps.length > 0 && (
        <div className="space-y-3 mb-4">
          {log.steps.map((step, idx) => (
            <div key={step.id} className="bg-gray-1 rounded-lg p-3">
              <p className="text-sm font-medium text-dark mb-1">
                Bước {idx + 1}: {step.step_description}
              </p>
              {step.device_status && (
                <p className="text-xs text-gray-500 mb-2">Tình trạng: {step.device_status}</p>
              )}
              {step.uses.length > 0 && (
                <div className="mt-2 space-y-1">
                  <p className="text-xs font-medium text-gray-400">Linh kiện dùng:</p>
                  {step.uses.map((u) => (
                    <div key={u.id} className="flex justify-between text-xs text-gray-600 pl-2">
                      <span>{u.product_name} × {u.quantity}</span>
                      <span>{Number(u.total).toLocaleString("vi-VN")}đ</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {log.steps.length === 0 && (
        <p className="text-gray-400 text-xs mb-4">Chưa có bước sửa nào</p>
      )}

      {/* Actions for my active log */}
      {isMyLog && !log.end_date && (
        <div className="space-y-3">
          <button
            onClick={() => setShowForm(!showForm)}
            className="text-sm text-blue border border-blue px-4 py-1.5 rounded-lg hover:bg-blue/5"
          >
            {showForm ? "Đóng form" : "+ Thêm bước sửa"}
          </button>

          {showForm && (
            <AddStepForm
              workLogId={log.id}
              onAdded={() => { setShowForm(false); onRefresh(); }}
            />
          )}

          <button
            onClick={handleComplete}
            disabled={completing}
            className="block text-sm bg-green-600 text-white px-4 py-1.5 rounded-lg hover:bg-green-700 disabled:opacity-60"
          >
            {completing ? "Đang lưu..." : "✓ Hoàn thành công việc"}
          </button>
        </div>
      )}
    </div>
  );
};

// ─── Main component ───────────────────────────────────────────────────────────

const RepairDetail = ({ repairId }: { repairId: number }) => {
  const router = useRouter();
  const [ticket, setTicket] = useState<RepairTicket | null>(null);
  const [loading, setLoading] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [msg, setMsg] = useState("");
  const [editingCost, setEditingCost] = useState(false);
  const [costValue, setCostValue] = useState("");
  const [savingCost, setSavingCost] = useState(false);
  const [costError, setCostError] = useState("");

  const currentUser = getStoredUser();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchRepairTicketById(repairId);
      setTicket(data);
    } catch {
      setMsg("Không tìm thấy phiếu sửa chữa");
    } finally {
      setLoading(false);
    }
  }, [repairId]);

  useEffect(() => {
    const u = getStoredUser();
    if (!u || !["technician", "branch_manager", "admin"].includes(u.role)) {
      router.replace("/");
      return;
    }
    load();
  }, [router, load]);

  const handleEditCost = (current: string | null) => {
    setCostValue(current ?? "");
    setCostError("");
    setEditingCost(true);
  };

  const handleSaveCost = async () => {
    if (!ticket) return;
    if (costValue === "" || Number(costValue) < 0) {
      setCostError("Chi phí thực tế phải từ 0 trở lên");
      return;
    }
    const totalPartsCost = ticket.work_logs
      .flatMap((l) => l.steps)
      .flatMap((s) => s.uses)
      .reduce((sum, u) => sum + Number(u.total), 0);
    if (totalPartsCost > 0 && Number(costValue) < totalPartsCost) {
      setCostError(
        `Chi phí thực tế không thể thấp hơn tổng tiền linh kiện (${totalPartsCost.toLocaleString("vi-VN")}đ)`
      );
      return;
    }
    setCostError("");
    setSavingCost(true);
    try {
      await patchRepairTicket(ticket.id, { actual_cost: costValue });
      setEditingCost(false);
      load();
    } catch {
      setMsg("Lỗi cập nhật chi phí");
    } finally {
      setSavingCost(false);
    }
  };

  const handleMarkRepaired = async () => {
    if (!ticket) return;
    if (ticket.actual_cost === null || ticket.actual_cost === undefined) {
      setMsg("Vui lòng nhập chi phí thực tế trước khi đánh dấu sửa xong");
      return;
    }
    setCompleting(true);
    try {
      await markRepairRepaired(ticket.id);
      setMsg("Đã đánh dấu sửa xong! Lễ tân sẽ bàn giao cho khách.");
      load();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { error?: string } } };
      setMsg(e?.response?.data?.error ?? "Lỗi cập nhật trạng thái");
    } finally {
      setCompleting(false);
    }
  };

  if (loading) return <div className="py-20 text-center text-gray-400">Đang tải...</div>;
  if (!ticket) return <div className="py-20 text-center text-gray-400">{msg || "Không tìm thấy"}</div>;

  const myLog = ticket.work_logs.find((l) => l.technician === currentUser?.id);
  const activeLog = ticket.work_logs.find((l) => !l.end_date);

  return (
    <section className="py-12 bg-gray-2 min-h-screen">
      <div className="max-w-[900px] mx-auto px-4 sm:px-8">
        {/* Back */}
        <button
          onClick={() => router.back()}
          className="text-sm text-blue hover:underline mb-6 flex items-center gap-1"
        >
          ← Quay lại
        </button>

        {msg && <div className="mb-4 px-4 py-2.5 rounded-lg bg-blue/10 text-blue text-sm">{msg}</div>}

        {/* Ticket header */}
        <div className="bg-white rounded-xl border border-gray-3 p-6 mb-6">
          <div className="flex items-start justify-between gap-4 mb-5">
            <div>
              <h1 className="text-2xl font-bold text-dark">Phiếu #{ticket.id}</h1>
              <p className="text-xs text-gray-400 mt-1">Tạo lúc: {fmtDateTime(ticket.created_at)}</p>
            </div>
            <div className="text-right space-y-2">
              <span className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${REPAIR_STATUS_CLASS[ticket.repair_status]}`}>
                {REPAIR_STATUS[ticket.repair_status]}
              </span>
              <div>
                <span className={`inline-block px-2 py-0.5 rounded-full text-xs ${ticket.payment_status === "paid" ? "text-green-600 bg-green-50" : "text-orange-600 bg-orange-50"}`}>
                  {PAYMENT_LABELS[ticket.payment_status]}
                </span>
              </div>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-5 text-sm">
            <InfoRow label="Khách hàng" value={ticket.customer_display_name} />
            <InfoRow label="Số điện thoại" value={ticket.customer_phone ?? "—"} />
            <InfoRow label="Chi nhánh" value={ticket.branch_name ?? "—"} />
            <InfoRow label="Lễ tân tiếp nhận" value={ticket.receptionist_name ?? "—"} />
            <InfoRow label="Kỹ thuật viên" value={ticket.technician_name ?? "Chưa có"} />
            <InfoRow label="Sản phẩm" value={ticket.product_name ?? ticket.product_description ?? "—"} />
            <div>
              <p className="text-xs text-gray-400 mb-0.5">Tình trạng bảo hành</p>
              {ticket.warranty_info ? (
                ticket.warranty_info.is_under_warranty ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium text-green-700 bg-green-50">
                    ✓ Còn bảo hành đến {new Date(ticket.warranty_info.end_date!).toLocaleDateString("vi-VN")}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium text-red-600 bg-red-50">
                    ✕ Hết bảo hành{ticket.warranty_info.end_date ? ` (${new Date(ticket.warranty_info.end_date).toLocaleDateString("vi-VN")})` : ""}
                  </span>
                )
              ) : (
                <span className="text-sm text-gray-400">Không có bảo hành</span>
              )}
            </div>
            <div className="sm:col-span-2">
              <InfoRow label="Mô tả vấn đề" value={ticket.issue_description ?? "—"} />
            </div>
            {ticket.estimated_cost && (
              <InfoRow label="Chi phí ước tính" value={`${Number(ticket.estimated_cost).toLocaleString("vi-VN")}đ`} />
            )}
            <div>
              <p className="text-xs text-gray-400 mb-0.5">Chi phí thực tế</p>
              {editingCost ? (
                <div className="flex flex-col gap-1 mt-1">
                  {(() => {
                    const partsTotal = ticket.work_logs
                      .flatMap((l) => l.steps)
                      .flatMap((s) => s.uses)
                      .reduce((sum, u) => sum + Number(u.total), 0);
                    return partsTotal > 0 ? (
                      <p className="text-xs text-gray-400">
                        Tổng linh kiện: <span className="font-medium text-dark">{partsTotal.toLocaleString("vi-VN")}đ</span> — chi phí thực tế phải lớn hơn
                      </p>
                    ) : null;
                  })()}
                  <div className="flex items-center gap-2">
                  <input
                    type="number"
                    value={costValue}
                    onChange={(e) => { setCostValue(e.target.value); setCostError(""); }}
                    className="border border-gray-3 rounded-md px-2 py-1 text-sm w-36 focus:outline-none focus:border-blue"
                    placeholder="0"
                    autoFocus
                  />
                  <button
                    onClick={handleSaveCost}
                    disabled={savingCost}
                    className="text-xs bg-blue text-white px-3 py-1 rounded-md hover:bg-blue-dark disabled:opacity-60"
                  >
                    {savingCost ? "..." : "Lưu"}
                  </button>
                  <button
                    onClick={() => { setEditingCost(false); setCostError(""); }}
                    className="text-xs text-gray-400 hover:text-gray-600"
                  >
                    Hủy
                  </button>
                  </div>
                  {costError && (
                    <p className="text-xs text-red-500">{costError}</p>
                  )}
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <p className="font-medium text-dark">
                    {ticket.actual_cost !== null && ticket.actual_cost !== undefined ? `${Number(ticket.actual_cost).toLocaleString("vi-VN")}đ` : "—"}
                  </p>
                  {ticket.technician === currentUser?.id && ticket.repair_status === "repairing" && (
                    <button
                      onClick={() => handleEditCost(ticket.actual_cost)}
                      className="text-xs text-blue hover:underline"
                    >
                      Sửa
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Work Logs */}
        <div className="mb-6">
          <h2 className="text-lg font-semibold text-dark mb-4">Nhật ký sửa chữa</h2>
          {ticket.work_logs.length === 0 && (
            <p className="text-gray-400 text-sm text-center py-6 bg-white rounded-xl border border-gray-3">
              Chưa có nhật ký sửa chữa
            </p>
          )}
          <div className="space-y-4">
            {ticket.work_logs.map((log) => (
              <WorkLogSection
                key={log.id}
                log={log}
                isMyLog={log.technician === currentUser?.id}
                onRefresh={load}
              />
            ))}
          </div>
        </div>

        {/* Complete ticket button */}
        {ticket.repair_status === "repairing" && ticket.technician === currentUser?.id && (
          <div className="bg-white rounded-xl border border-gray-3 p-5 text-center">
            {(ticket.actual_cost === null || ticket.actual_cost === undefined) && (
              <div className="mb-4 px-4 py-3 rounded-lg bg-yellow-light-4 text-yellow text-sm font-medium">
                ⚠ Bạn chưa nhập chi phí thực tế. Vui lòng cập nhật chi phí thực tế trước khi đánh dấu sửa xong.
              </div>
            )}
            <p className="text-sm text-gray-500 mb-3">
              {activeLog
                ? "Nhật ký đang mở sẽ được đóng tự động khi đánh dấu sửa xong."
                : "Tất cả công việc đã xong — đánh dấu thiết bị đã sửa xong?"}
            </p>
            <button
              onClick={handleMarkRepaired}
              disabled={completing || ticket.actual_cost === null || ticket.actual_cost === undefined}
              className="bg-green text-white px-8 py-3 rounded-xl font-semibold hover:bg-green-700 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {completing ? "Đang cập nhật..." : "✓ Đã sửa xong"}
            </button>
          </div>
        )}

        {ticket.repair_status === "repaired" && (
          <div className="text-center py-6 px-4 rounded-xl bg-green/10 text-green font-semibold">
            ✓ Thiết bị đã sửa xong — chờ lễ tân bàn giao cho khách
          </div>
        )}

        {ticket.repair_status === "completed" && (
          <div className="text-center py-6 text-green-600 font-semibold">
            ✓ Phiếu đã hoàn thành
          </div>
        )}
      </div>
    </section>
  );
};

const InfoRow = ({ label, value }: { label: string; value: string }) => (
  <div>
    <p className="text-xs text-gray-400 mb-0.5">{label}</p>
    <p className="font-medium text-dark">{value}</p>
  </div>
);

export default RepairDetail;
