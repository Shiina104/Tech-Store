"use client";

import { useCallback, useEffect, useState } from "react";
import { adminListCategories, adminCreateCategory, adminUpdateCategory, adminDeleteCategory, adminActivateCategory, AdminCategory } from "@/services/admin.api";

const inputCls = "w-full border border-gray-3 rounded-[5px] px-3 py-2 text-sm text-dark focus:outline-none focus:border-blue";

const Modal = ({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
    <div className="bg-white rounded-xl shadow-lg w-full max-w-sm mx-4">
      <div className="flex items-center justify-between px-6 py-4 border-b border-gray-3">
        <h3 className="font-semibold text-dark">{title}</h3>
        <button onClick={onClose} className="text-dark-5 hover:text-dark text-xl">✕</button>
      </div>
      <div className="px-6 py-5">{children}</div>
    </div>
  </div>
);

const CategoryModal = ({
  initial,
  onClose,
  onSaved,
}: {
  initial: AdminCategory | null;
  onClose: () => void;
  onSaved: () => void;
}) => {
  const [name, setName] = useState(initial?.name ?? "");
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  const handleSave = async () => {
    if (!name.trim()) { setErr("Tên danh mục là bắt buộc"); return; }
    setSaving(true); setErr("");
    try {
      if (initial) await adminUpdateCategory(initial.id, name.trim());
      else await adminCreateCategory(name.trim());
      onSaved();
    } catch (e: unknown) {
      const ex = e as { response?: { data?: Record<string, string[]> } };
      const d = ex?.response?.data;
      setErr(d ? Object.values(d).flat().join(" · ") : "Lưu thất bại");
    } finally { setSaving(false); }
  };

  return (
    <Modal title={initial ? `Sửa: ${initial.name}` : "Thêm danh mục"} onClose={onClose}>
      <div className="space-y-3">
        <div>
          <label className="block text-xs text-dark-5 mb-1">Tên danh mục *</label>
          <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} />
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

const CategoriesTab = () => {
  const [cats, setCats] = useState<AdminCategory[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [debSearch, setDebSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [modal, setModal] = useState<AdminCategory | "new" | null>(null);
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
    adminListCategories(params)
      .then((r) => { setCats(r.results); setTotal(r.count); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [page, debSearch]);

  useEffect(() => { load(); }, [load]);

  const handleToggleActive = async (c: AdminCategory) => {
    if (c.active !== false) {
      if (!confirm(`Vô hiệu hoá danh mục "${c.name}"?`)) return;
      try { await adminDeleteCategory(c.id); setMsg("Đã vô hiệu hoá"); load(); }
      catch { setMsg("Thao tác thất bại"); }
    } else {
      try { await adminActivateCategory(c.id); setMsg("Đã kích hoạt"); load(); }
      catch { setMsg("Thao tác thất bại"); }
    }
  };

  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <div className="space-y-4">
      <div className="flex gap-3 items-center flex-wrap">
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Tìm danh mục..."
          className="flex-1 min-w-[200px] border border-gray-3 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:border-blue" />
        <button onClick={() => { setModal("new"); setMsg(""); }} className="px-4 py-2 bg-blue text-white rounded-lg text-sm hover:bg-blue-dark">
          + Thêm danh mục
        </button>
      </div>
      {msg && <p className="text-sm text-green">{msg}</p>}

      <div className="bg-white rounded-xl border border-gray-3 overflow-hidden">
        <div className="flex px-5 py-3 bg-gray-2 border-b border-gray-3 gap-3 text-2xs font-medium text-dark-5 uppercase">
          <div className="flex-1">Tên danh mục</div>
          <div className="w-[100px]">Số sản phẩm</div>
          <div className="w-[80px]">Hành động</div>
        </div>
        {loading ? (
          <p className="text-center text-dark-5 py-10">Đang tải...</p>
        ) : cats.length === 0 ? (
          <p className="text-center text-dark-5 py-10">Không có danh mục</p>
        ) : cats.map((c) => (
          <div key={c.id} className={`flex items-center gap-3 px-5 py-3 border-b border-gray-3 last:border-0 hover:bg-gray-1 ${c.active === false ? "opacity-60" : ""}`}>
            <div className="flex-1 text-sm font-medium text-dark">
              {c.name}
              {c.active === false && <span className="ml-2 text-2xs px-1.5 py-0.5 rounded bg-red-light-5 text-red">Đã khoá</span>}
            </div>
            <div className="w-[100px] text-sm text-dark-5 text-center">{c.products_count ?? "—"}</div>
            <div className="w-[100px] flex gap-2">
              <button onClick={() => { setModal(c); setMsg(""); }} className="text-xs text-blue hover:underline">Sửa</button>
              {c.active !== false
                ? <button onClick={() => handleToggleActive(c)} className="text-xs text-red hover:underline">Vô hiệu</button>
                : <button onClick={() => handleToggleActive(c)} className="text-xs text-green hover:underline">Kích hoạt</button>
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
        <CategoryModal
          initial={modal === "new" ? null : modal}
          onClose={() => setModal(null)}
          onSaved={() => { setModal(null); load(); setMsg(modal === "new" ? "Đã thêm danh mục" : "Đã cập nhật"); }}
        />
      )}
    </div>
  );
};

export default CategoriesTab;
