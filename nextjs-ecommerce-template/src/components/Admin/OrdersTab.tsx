"use client";

import { useCallback, useEffect, useState } from "react";
import { adminListOrders, adminUpdateOrder } from "@/services/admin.api";
import { Order } from "@/services/order.api";

const STATUS_LABELS: Record<string, string> = {
  pending: "Chờ xác nhận", accepted: "Đã xác nhận", completed: "Hoàn thành",
  rejected: "Bị từ chối", cancelled: "Đã huỷ",
};
const STATUS_CLASS: Record<string, string> = {
  pending: "text-yellow bg-yellow-light-4", accepted: "text-blue bg-blue/10",
  completed: "text-green bg-green-light-6", rejected: "text-red bg-red-light-6",
  cancelled: "text-dark-5 bg-gray-2",
};
const PAYMENT_LABELS: Record<string, string> = { unpaid: "Chưa TT", paid: "Đã TT", cancelled: "Đã huỷ" };

const Modal = ({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
    <div className="bg-white rounded-xl shadow-lg w-full max-w-md mx-4 max-h-[90vh] overflow-y-auto">
      <div className="flex items-center justify-between px-6 py-4 border-b border-gray-3">
        <h3 className="font-semibold text-dark">{title}</h3>
        <button onClick={onClose} className="text-dark-5 hover:text-dark text-xl">✕</button>
      </div>
      <div className="px-6 py-5">{children}</div>
    </div>
  </div>
);

const inputCls = "w-full border border-gray-3 rounded-[5px] px-3 py-2 text-sm text-dark focus:outline-none focus:border-blue";

const EditOrderModal = ({ order, onClose, onSaved }: { order: Order; onClose: () => void; onSaved: () => void }) => {
  const [status, setStatus] = useState(order.status);
  const [paymentStatus, setPaymentStatus] = useState(order.payment_status);
  const [note, setNote] = useState(order.note ?? "");
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  const handleSave = async () => {
    setSaving(true); setErr("");
    try {
      await adminUpdateOrder(order.id, { status, payment_status: paymentStatus, note });
      onSaved();
    } catch { setErr("Cập nhật thất bại"); } finally { setSaving(false); }
  };

  return (
    <Modal title={`Đơn #${order.id}`} onClose={onClose}>
      <div className="space-y-4">
        <div>
          <p className="text-xs text-dark-5 mb-1">Khách hàng</p>
          <p className="text-sm font-medium text-dark">{order.customer_display_name}</p>
          {order.customer_phone && <p className="text-xs text-dark-5">{order.customer_phone}</p>}
        </div>
        <div>
          <label className="block text-xs text-dark-5 mb-1">Trạng thái đơn</label>
          <select className={inputCls} value={status} onChange={(e) => setStatus(e.target.value)}>
            {Object.entries(STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs text-dark-5 mb-1">Thanh toán</label>
          <select className={inputCls} value={paymentStatus} onChange={(e) => setPaymentStatus(e.target.value)}>
            {Object.entries(PAYMENT_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs text-dark-5 mb-1">Ghi chú</label>
          <textarea className={inputCls} rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
        </div>
        {err && <p className="text-xs text-red">{err}</p>}
        <div className="flex gap-3 pt-1">
          <button onClick={onClose} className="flex-1 py-2 border border-gray-3 rounded-[5px] text-sm">Huỷ</button>
          <button onClick={handleSave} disabled={saving} className="flex-1 py-2 bg-blue text-white rounded-[5px] text-sm disabled:opacity-60">
            {saving ? "Đang lưu..." : "Lưu"}
          </button>
        </div>
      </div>
    </Modal>
  );
};

const OrdersTab = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState("");
  const [payFilter, setPayFilter] = useState("");
  const [loading, setLoading] = useState(false);
  const [editOrder, setEditOrder] = useState<Order | null>(null);
  const [msg, setMsg] = useState("");
  const PAGE_SIZE = 20;

  useEffect(() => { setPage(1); }, [statusFilter, payFilter]);

  const load = useCallback(() => {
    setLoading(true);
    const params: Record<string, string> = { page: String(page), page_size: String(PAGE_SIZE) };
    if (statusFilter) params.status = statusFilter;
    if (payFilter) params.payment_status = payFilter;
    adminListOrders(params)
      .then((r) => { setOrders((r.results ?? []) as Order[]); setTotal(r.count); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [page, statusFilter, payFilter]);

  useEffect(() => { load(); }, [load]);

  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <div className="space-y-4">
      <div className="flex gap-3 items-center flex-wrap">
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="border border-gray-3 rounded-lg px-3 py-2 text-sm bg-white">
          <option value="">Tất cả trạng thái</option>
          {Object.entries(STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select value={payFilter} onChange={(e) => setPayFilter(e.target.value)} className="border border-gray-3 rounded-lg px-3 py-2 text-sm bg-white">
          <option value="">Tất cả thanh toán</option>
          {Object.entries(PAYMENT_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <button onClick={load} className="px-4 py-2 border border-gray-3 rounded-lg text-sm hover:border-blue">↻ Làm mới</button>
        <span className="ml-auto text-sm text-dark-5">Tổng: {total} đơn</span>
      </div>
      {msg && <p className="text-sm text-green">{msg}</p>}

      <div className="bg-white rounded-xl border border-gray-3 overflow-hidden">
        <div className="hidden md:flex px-5 py-3 bg-gray-2 border-b border-gray-3 gap-3 text-2xs font-medium text-dark-5 uppercase">
          <div className="w-[70px]">Mã đơn</div>
          <div className="w-[100px]">Ngày</div>
          <div className="flex-1">Khách hàng</div>
          <div className="w-[110px]">Trạng thái</div>
          <div className="w-[90px]">Thanh toán</div>
          <div className="w-[100px] text-right">Tổng tiền</div>
          <div className="w-[50px]">Action</div>
        </div>
        {loading ? (
          <p className="text-center text-dark-5 py-10">Đang tải...</p>
        ) : orders.length === 0 ? (
          <p className="text-center text-dark-5 py-10">Không có đơn hàng</p>
        ) : orders.map((o) => (
          <div key={o.id} className="flex flex-wrap md:flex-nowrap items-center gap-3 px-5 py-3 border-b border-gray-3 last:border-0 hover:bg-gray-1">
            <div className="w-[70px] shrink-0 text-sm font-medium text-blue">#{o.id}</div>
            <div className="w-[100px] shrink-0 text-xs text-dark-5">{new Date(o.created_at).toLocaleDateString("vi-VN")}</div>
            <div className="flex-1 min-w-0">
              <p className="text-sm text-dark truncate">{o.customer_display_name}</p>
              <p className="text-xs text-dark-5">{o.customer_phone || o.saler_name && `NV: ${o.saler_name}` || ""}</p>
            </div>
            <div className="w-[110px] shrink-0">
              <span className={`text-xs px-2 py-0.5 rounded-full ${STATUS_CLASS[o.status] ?? "bg-gray-2 text-dark-5"}`}>
                {STATUS_LABELS[o.status] ?? o.status}
              </span>
            </div>
            <div className="w-[90px] shrink-0 text-xs text-dark-5">{PAYMENT_LABELS[o.payment_status] ?? o.payment_status}</div>
            <div className="w-[100px] shrink-0 text-sm font-medium text-dark text-right">
              {Number(o.total_amount).toLocaleString("vi-VN")}đ
            </div>
            <div className="w-[50px] shrink-0">
              <button onClick={() => { setEditOrder(o); setMsg(""); }} className="text-xs text-blue hover:underline">Sửa</button>
            </div>
          </div>
        ))}
      </div>

      {totalPages > 1 && (
        <div className="flex justify-center gap-2">
          <button disabled={page === 1} onClick={() => setPage(p => p - 1)} className="px-3 py-1.5 text-xs border border-gray-3 rounded-[5px] disabled:opacity-40">← Trước</button>
          <span className="px-3 py-1.5 text-xs">{page}/{totalPages}</span>
          <button disabled={page === totalPages} onClick={() => setPage(p => p + 1)} className="px-3 py-1.5 text-xs border border-gray-3 rounded-[5px] disabled:opacity-40">Tiếp →</button>
        </div>
      )}

      {editOrder && (
        <EditOrderModal
          order={editOrder}
          onClose={() => setEditOrder(null)}
          onSaved={() => { setEditOrder(null); load(); setMsg("Đã cập nhật đơn"); }}
        />
      )}
    </div>
  );
};

export default OrdersTab;
