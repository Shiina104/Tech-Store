"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { adminListProducts, adminListCategories, adminDeleteProduct, adminActivateProduct, AdminProduct, AdminCategory } from "@/services/admin.api";

const ProductsTab = () => {
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [debSearch, setDebSearch] = useState("");
  const [catFilter, setCatFilter] = useState("");
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState("");
  const [cats, setCats] = useState<AdminCategory[]>([]);
  const PAGE_SIZE = 20;

  useEffect(() => {
    adminListCategories({ page_size: "100" }).then((r) => setCats(r.results)).catch(() => {});
  }, []);

  useEffect(() => {
    const t = setTimeout(() => setDebSearch(search), 350);
    return () => clearTimeout(t);
  }, [search]);
  useEffect(() => { setPage(1); }, [debSearch, catFilter]);

  const load = useCallback(() => {
    setLoading(true);
    const params: Record<string, string> = { page: String(page), page_size: String(PAGE_SIZE) };
    if (debSearch) params.q = debSearch;
    if (catFilter) params.category_id = catFilter;
    adminListProducts(params)
      .then((r) => { setProducts(r.results as AdminProduct[]); setTotal(r.count); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [page, debSearch, catFilter]);

  useEffect(() => { load(); }, [load]);

  const handleToggleActive = async (p: AdminProduct) => {
    if (p.active) {
      if (!confirm(`Vô hiệu hoá sản phẩm "${p.name}"?`)) return;
      try { await adminDeleteProduct(p.id); setMsg("Đã vô hiệu hoá sản phẩm"); load(); }
      catch { setMsg("Thao tác thất bại"); }
    } else {
      try { await adminActivateProduct(p.id); setMsg("Đã kích hoạt sản phẩm"); load(); }
      catch { setMsg("Thao tác thất bại"); }
    }
  };

  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <div className="space-y-4">
      <div className="flex gap-3 items-center flex-wrap">
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Tìm sản phẩm..."
          className="flex-1 min-w-[200px] border border-gray-3 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:border-blue" />
        <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className="border border-gray-3 rounded-lg px-3 py-2 text-sm bg-white">
          <option value="">Tất cả danh mục</option>
          {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <button onClick={load} className="px-4 py-2 border border-gray-3 rounded-lg text-sm bg-white hover:border-blue">↻ Làm mới</button>
        <Link href="/admin/products/create" className="px-4 py-2 bg-blue text-white rounded-lg text-sm hover:bg-blue-dark transition-colors whitespace-nowrap">
          + Thêm sản phẩm
        </Link>
      </div>
      {msg && <p className="text-sm text-green">{msg}</p>}

      <div className="bg-white rounded-xl border border-gray-3 overflow-hidden">
        <div className="hidden md:flex px-5 py-3 bg-gray-2 border-b border-gray-3 gap-3 text-2xs font-medium text-dark-5 uppercase">
          <div className="flex-1">Tên sản phẩm</div>
          <div className="w-[110px]">Danh mục</div>
          <div className="w-[110px]">Giá nhập</div>
          <div className="w-[110px]">Giá bán</div>
          <div className="w-[80px]">Trạng thái</div>
          <div className="w-[80px]">Hành động</div>
        </div>
        {loading ? (
          <p className="text-center text-dark-5 py-10">Đang tải...</p>
        ) : products.length === 0 ? (
          <p className="text-center text-dark-5 py-10">Không có sản phẩm nào</p>
        ) : products.map((p) => (
          <div key={p.id} className={`flex flex-wrap md:flex-nowrap items-center gap-3 px-5 py-3 border-b border-gray-3 last:border-0 hover:bg-gray-1 ${!p.active ? "opacity-60" : ""}`}>
            <div className="w-[60px] shrink-0 text-xs text-dark-5">#{p.id}</div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-dark truncate">{p.name}</p>
              <p className="text-xs text-dark-5">{p.category_name || "—"}</p>
            </div>
            <div className="w-[110px] shrink-0 text-sm text-dark-5">{Number(p.price).toLocaleString("vi-VN")}đ</div>
            <div className="w-[110px] shrink-0 text-sm text-dark font-medium">{Number(p.selling_price).toLocaleString("vi-VN")}đ</div>
            <div className="w-[80px] shrink-0">
              <span className={`text-xs px-2 py-0.5 rounded-full ${p.active ? "bg-green-light-6 text-green" : "bg-red-light-5 text-red"}`}>
                {p.active ? "Đang bán" : "Ngừng"}
              </span>
            </div>
            <div className="w-[90px] shrink-0 flex gap-2 justify-end">
              <Link href={`/admin/products/${p.id}/edit`} className="text-xs text-blue hover:underline">Sửa</Link>
              {p.active
                ? <button onClick={() => handleToggleActive(p)} className="text-xs text-red hover:underline">Vô hiệu</button>
                : <button onClick={() => handleToggleActive(p)} className="text-xs text-green hover:underline">Kích hoạt</button>
              }
            </div>
          </div>
        ))}
      </div>

      {totalPages > 1 && (
        <div className="flex justify-center gap-2">
          <button disabled={page === 1} onClick={() => setPage(pp => pp - 1)} className="px-3 py-1.5 text-xs border border-gray-3 rounded-[5px] bg-white disabled:opacity-40">← Trước</button>
          <span className="px-3 py-1.5 text-xs">{page} / {totalPages}</span>
          <button disabled={page === totalPages} onClick={() => setPage(pp => pp + 1)} className="px-3 py-1.5 text-xs border border-gray-3 rounded-[5px] bg-white disabled:opacity-40">Tiếp →</button>
        </div>
      )}

    </div>
  );
};

export default ProductsTab;
