"use client";

import { useCallback, useEffect, useState } from "react";
import {
  adminListBranches,
  adminCreateBranch,
  adminUpdateBranch,
  adminDeleteBranch,
  adminActivateBranch,
  AdminBranch,
} from "@/services/admin.api";

const inputCls = "w-full border border-gray-3 rounded-[5px] px-3 py-2 text-sm text-dark focus:outline-none focus:border-blue";

const Modal = ({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
    <div className="bg-white rounded-xl shadow-lg w-full max-w-md mx-4">
      <div className="flex items-center justify-between px-6 py-4 border-b border-gray-3">
        <h3 className="font-semibold text-dark">{title}</h3>
        <button onClick={onClose} className="text-dark-5 hover:text-dark text-xl">✕</button>
      </div>
      <div className="px-6 py-5">{children}</div>
    </div>
  </div>
);

type BranchForm = { name: string; address: string; phone: string; email: string; opening_hours: string };

const emptyForm = (): BranchForm => ({ name: "", address: "", phone: "", email: "", opening_hours: "" });

const BranchModal = ({
  initial,
  onClose,
  onSaved,
}: {
  initial: AdminBranch | null;
  onClose: () => void;
  onSaved: () => void;
}) => {
  const [f, setF] = useState<BranchForm>(
    initial
      ? { name: initial.name, address: initial.address, phone: initial.phone, email: initial.email ?? "", opening_hours: initial.opening_hours ?? "" }
      : emptyForm()
  );
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  const set = (k: keyof BranchForm) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setF((p) => ({ ...p, [k]: e.target.value }));

  const handleSave = async () => {
    if (!f.name || !f.address || !f.phone) { setErr("Tên, địa chỉ và SĐT là bắt buộc"); return; }
    setSaving(true); setErr("");
    try {
      if (initial) await adminUpdateBranch(initial.id, f);
      else await adminCreateBranch(f);
      onSaved();
    } catch (e: unknown) {
      const err = e as { response?: { data?: Record<string, string[]> } };
      const d = err?.response?.data;
      setErr(d ? Object.values(d).flat().join(" · ") : "Lưu thất bại");
    } finally { setSaving(false); }
  };

  return (
    <Modal title={initial ? `Sửa: ${initial.name}` : "Thêm chi nhánh"} onClose={onClose}>
      <div className="space-y-3">
        <div>
          <label className="block text-xs text-dark-5 mb-1">Tên chi nhánh *</label>
          <input className={inputCls} value={f.name} onChange={set("name")} />
        </div>
        <div>
          <label className="block text-xs text-dark-5 mb-1">Địa chỉ *</label>
          <textarea className={inputCls} rows={2} value={f.address} onChange={set("address")} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-dark-5 mb-1">SĐT *</label>
            <input className={inputCls} value={f.phone} onChange={set("phone")} />
          </div>
          <div>
            <label className="block text-xs text-dark-5 mb-1">Email</label>
            <input className={inputCls} value={f.email} onChange={set("email")} />
          </div>
        </div>
        <div>
          <label className="block text-xs text-dark-5 mb-1">Giờ làm việc</label>
          <input className={inputCls} value={f.opening_hours} onChange={set("opening_hours")} placeholder="VD: 8:00 - 21:00" />
        </div>
        {err && <p className="text-xs text-red">{err}</p>}
        <div className="flex gap-3 pt-2">
          <button onClick={onClose} className="flex-1 py-2 border border-gray-3 rounded-[5px] text-sm">Huỷ</button>
          <button onClick={handleSave} disabled={saving} className="flex-1 py-2 bg-blue text-white rounded-[5px] text-sm disabled:opacity-60">
            {saving ? "Đang lưu..." : "Lưu"}
          </button>
        </div>
      </div>
    </Modal>
  );
};

const BranchesTab = () => {
  const [branches, setBranches] = useState<AdminBranch[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [debSearch, setDebSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [modal, setModal] = useState<AdminBranch | "new" | null>(null);
  const [msg, setMsg] = useState("");
  const PAGE_SIZE = 20;

  useEffect(() => {
    const t = setTimeout(() => setDebSearch(search), 350);
    return () => clearTimeout(t);
  }, [search]);
  useEffect(() => { setPage(1); }, [debSearch]);

  const load = useCallback(() => {
    setLoading(true);
    const params: Record<string, string> = { page: String(page), page_size: String(PAGE_SIZE) };
    if (debSearch) params.q = debSearch;
    adminListBranches(params)
      .then((r) => { setBranches(r.results); setTotal(r.count); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [page, debSearch]);

  useEffect(() => { load(); }, [load]);

  const handleToggleActive = async (b: AdminBranch) => {
    if (b.active !== false) {
      if (!confirm(`Vô hiệu hoá chi nhánh "${b.name}"?`)) return;
      try { await adminDeleteBranch(b.id); setMsg("Đã vô hiệu hoá"); load(); }
      catch { setMsg("Thao tác thất bại"); }
    } else {
      try { await adminActivateBranch(b.id); setMsg("Đã kích hoạt"); load(); }
      catch { setMsg("Thao tác thất bại"); }
    }
  };

  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <div className="space-y-4">
      <div className="flex gap-3 items-center flex-wrap">
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Tìm chi nhánh..."
          className="flex-1 min-w-[200px] border border-gray-3 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:border-blue" />
        <button onClick={() => { setModal("new"); setMsg(""); }} className="px-4 py-2 bg-blue text-white rounded-lg text-sm hover:bg-blue-dark">
          + Thêm chi nhánh
        </button>
      </div>
      {msg && <p className="text-sm text-green">{msg}</p>}

      <div className="bg-white rounded-xl border border-gray-3 overflow-hidden">
        <div className="hidden md:flex px-5 py-3 bg-gray-2 border-b border-gray-3 gap-3 text-2xs font-medium text-dark-5 uppercase">
          <div className="flex-1">Tên / Địa chỉ</div>
          <div className="w-[120px]">SĐT</div>
          <div className="w-[150px]">Email</div>
          <div className="w-[120px]">Giờ làm</div>
          <div className="w-[80px]">Hành động</div>
        </div>
        {loading ? (
          <p className="text-center text-dark-5 py-10">Đang tải...</p>
        ) : branches.length === 0 ? (
          <p className="text-center text-dark-5 py-10">Không có chi nhánh</p>
        ) : branches.map((b) => (
          <div key={b.id} className={`flex flex-wrap md:flex-nowrap items-center gap-3 px-5 py-3 border-b border-gray-3 last:border-0 hover:bg-gray-1 ${b.active === false ? "opacity-60" : ""}`}>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-dark">
                {b.name}
                {b.active === false && <span className="ml-2 text-2xs px-1.5 py-0.5 rounded bg-red-light-5 text-red">Đã khoá</span>}
              </p>
              <p className="text-xs text-dark-5 truncate">{b.address}</p>
            </div>
            <div className="w-[120px] shrink-0 text-sm text-dark-5">{b.phone}</div>
            <div className="w-[150px] shrink-0 text-sm text-dark-5 truncate">{b.email || "—"}</div>
            <div className="w-[120px] shrink-0 text-xs text-dark-5">{b.opening_hours || "—"}</div>
            <div className="w-[100px] shrink-0 flex gap-2">
              <button onClick={() => { setModal(b); setMsg(""); }} className="text-xs text-blue hover:underline">Sửa</button>
              {b.active !== false
                ? <button onClick={() => handleToggleActive(b)} className="text-xs text-red hover:underline">Vô hiệu</button>
                : <button onClick={() => handleToggleActive(b)} className="text-xs text-green hover:underline">Kích hoạt</button>
              }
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

      {modal !== null && (
        <BranchModal
          initial={modal === "new" ? null : modal}
          onClose={() => setModal(null)}
          onSaved={() => { setModal(null); load(); setMsg(modal === "new" ? "Đã thêm chi nhánh" : "Đã cập nhật"); }}
        />
      )}
    </div>
  );
};

export default BranchesTab;
