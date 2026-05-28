"use client";

import { useEffect, useRef, useState } from "react";
import { adminListCategories, AdminCategory, AdminProduct, AdminProductDetail } from "@/services/admin.api";
import Image from "next/image";

const inputCls =
  "w-full border border-gray-3 rounded-[5px] px-3 py-2 text-sm text-dark focus:outline-none focus:border-blue bg-white";
const labelCls = "block text-xs font-medium text-dark-5 mb-1";

export type ProductFormState = {
  name: string;
  category: string;
  price: string;
  selling_price: string;
  warranty_period: string;
  description: string;
  active: boolean;
  details: AdminProductDetail[];
  /** existing image URLs (id + url) — only on edit */
  existingImages: { id: number; url: string; toDelete: boolean }[];
  /** new file uploads */
  newImages: File[];
};

export const emptyFormState = (): ProductFormState => ({
  name: "",
  category: "",
  price: "",
  selling_price: "",
  warranty_period: "12",
  description: "",
  active: true,
  details: [{ name: "", description: "" }],
  existingImages: [],
  newImages: [],
});

export const productToFormState = (p: AdminProduct): ProductFormState => ({
  name: p.name,
  category: p.category ? String(p.category) : "",
  price: p.price,
  selling_price: p.selling_price,
  warranty_period: p.warranty_period ? String(p.warranty_period) : "12",
  description: p.description ?? "",
  active: p.active,
  details:
    p.details && p.details.length > 0
      ? p.details.map((d) => ({ id: d.id, name: d.name, description: d.description ?? "" }))
      : [{ name: "", description: "" }],
  existingImages: (p.images ?? []).map((img) => ({
    id: img.id!,
    url: img.image,
    toDelete: false,
  })),
  newImages: [],
});

export const buildFormData = (form: ProductFormState): FormData => {
  const fd = new FormData();
  fd.append("name", form.name);
  fd.append("category", form.category);
  fd.append("price", form.price);
  fd.append("selling_price", form.selling_price);
  fd.append("warranty_period", form.warranty_period || "12");
  fd.append("description", form.description);
  fd.append("active", form.active ? "true" : "false");

  const details = form.details
    .filter((d) => d.name.trim())
    .map((d) => ({
      ...(d.id ? { id: d.id } : {}),
      name: d.name.trim(),
      description: d.description?.trim() || null,
    }));
  fd.append("details_json", JSON.stringify(details));

  const imageOps = form.existingImages
    .filter((img) => img.toDelete)
    .map((img) => ({ id: img.id, delete: true }));
  fd.append("image_ops_json", JSON.stringify(imageOps));

  form.newImages.forEach((file) => fd.append("new_images", file));

  return fd;
};

type Props = {
  initialState: ProductFormState;
  onSubmit: (fd: FormData) => Promise<void>;
  submitLabel: string;
  onCancel: () => void;
};

const ProductForm = ({ initialState, onSubmit, submitLabel, onCancel }: Props) => {
  const [form, setForm] = useState<ProductFormState>(initialState);
  const [cats, setCats] = useState<AdminCategory[]>([]);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);

  useEffect(() => {
    adminListCategories({ page_size: "100" })
      .then((r) => setCats(r.results))
      .catch(() => {});
  }, []);

  // revoke old object URLs
  useEffect(() => {
    return () => {
      previewUrls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [previewUrls]);

  const setField = <K extends keyof ProductFormState>(key: K, value: ProductFormState[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  // ── Details ──────────────────────────────────────────────────────────────────
  const setDetail = (i: number, key: "name" | "description", val: string) =>
    setForm((f) => {
      const d = [...f.details];
      d[i] = { ...d[i], [key]: val };
      return { ...f, details: d };
    });

  const addDetail = () =>
    setForm((f) => ({ ...f, details: [...f.details, { name: "", description: "" }] }));

  const removeDetail = (i: number) =>
    setForm((f) => {
      const d = [...f.details];
      if (d[i].id) {
        // mark existing for deletion
        d[i] = { ...d[i], delete: true };
      } else {
        d.splice(i, 1);
      }
      return { ...f, details: d };
    });

  // ── Images ───────────────────────────────────────────────────────────────────
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    const urls = files.map((f) => URL.createObjectURL(f));
    setPreviewUrls((prev) => [...prev, ...urls]);
    setForm((f) => ({ ...f, newImages: [...f.newImages, ...files] }));
    e.target.value = "";
  };

  const removeNewImage = (i: number) => {
    URL.revokeObjectURL(previewUrls[i]);
    setPreviewUrls((prev) => prev.filter((_, idx) => idx !== i));
    setForm((f) => ({ ...f, newImages: f.newImages.filter((_, idx) => idx !== i) }));
  };

  const toggleDeleteExisting = (i: number) =>
    setForm((f) => {
      const imgs = [...f.existingImages];
      imgs[i] = { ...imgs[i], toDelete: !imgs[i].toDelete };
      return { ...f, existingImages: imgs };
    });

  // ── Submit ───────────────────────────────────────────────────────────────────
  const handleSubmit = async () => {
    if (!form.name.trim()) { setErr("Tên sản phẩm là bắt buộc"); return; }
    if (!form.category) { setErr("Chọn danh mục"); return; }
    if (!form.price || isNaN(Number(form.price))) { setErr("Giá nhập không hợp lệ"); return; }
    if (!form.selling_price || isNaN(Number(form.selling_price))) { setErr("Giá bán không hợp lệ"); return; }

    setSaving(true);
    setErr("");
    try {
      await onSubmit(buildFormData(form));
    } catch (e: unknown) {
      const ex = e as { response?: { data?: Record<string, unknown> } };
      const d = ex?.response?.data;
      if (d) {
        const msg = Object.entries(d)
          .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(", ") : String(v)}`)
          .join(" · ");
        setErr(msg);
      } else {
        setErr("Có lỗi xảy ra. Vui lòng thử lại.");
      }
    } finally {
      setSaving(false);
    }
  };

  const visibleDetails = form.details.filter((d) => !d.delete);

  return (
    <div className="space-y-8">
      {/* ── Thông tin cơ bản ─────────────────────────────────── */}
      <section className="bg-white rounded-xl border border-gray-3 p-6">
        <h2 className="font-semibold text-dark mb-5">Thông tin cơ bản</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label className={labelCls}>Tên sản phẩm *</label>
            <input className={inputCls} value={form.name} onChange={(e) => setField("name", e.target.value)} placeholder="Nhập tên sản phẩm..." />
          </div>
          <div>
            <label className={labelCls}>Danh mục *</label>
            <select className={inputCls} value={form.category} onChange={(e) => setField("category", e.target.value)}>
              <option value="">-- Chọn danh mục --</option>
              {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className={labelCls}>Bảo hành (tháng)</label>
            <input className={inputCls} type="number" min="0" value={form.warranty_period}
              onChange={(e) => setField("warranty_period", e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Giá nhập (đ) *</label>
            <input className={inputCls} type="number" min="0" step="1000" value={form.price}
              onChange={(e) => setField("price", e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Giá bán (đ) *</label>
            <input className={inputCls} type="number" min="0" step="1000" value={form.selling_price}
              onChange={(e) => setField("selling_price", e.target.value)} />
          </div>
          <div className="md:col-span-2">
            <label className={labelCls}>Mô tả</label>
            <textarea className={inputCls} rows={4} value={form.description}
              onChange={(e) => setField("description", e.target.value)}
              placeholder="Mô tả chi tiết sản phẩm..." />
          </div>
          <div className="md:col-span-2 flex items-center gap-2">
            <input type="checkbox" id="prod-active" checked={form.active}
              onChange={(e) => setField("active", e.target.checked)}
              className="w-4 h-4 accent-blue" />
            <label htmlFor="prod-active" className="text-sm text-dark">Đang kinh doanh (hiển thị trên shop)</label>
          </div>
        </div>
      </section>

      {/* ── Thông số kỹ thuật ────────────────────────────────── */}
      <section className="bg-white rounded-xl border border-gray-3 p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-semibold text-dark">Thông số kỹ thuật</h2>
          <button type="button" onClick={addDetail}
            className="text-sm text-blue hover:underline flex items-center gap-1">
            + Thêm thông số
          </button>
        </div>
        {visibleDetails.length === 0 && (
          <p className="text-sm text-dark-5">Chưa có thông số. Nhấn "+ Thêm thông số" để thêm.</p>
        )}
        <div className="space-y-3">
          {form.details.map((d, i) => {
            if (d.delete) return null;
            const visIdx = form.details.slice(0, i).filter((x) => !x.delete).length;
            return (
              <div key={i} className="grid grid-cols-12 gap-3 items-start">
                <div className="col-span-1 pt-2 text-xs text-dark-5 text-center">#{visIdx + 1}</div>
                <div className="col-span-4">
                  <input className={inputCls} placeholder="Tên thông số (VD: CPU)" value={d.name}
                    onChange={(e) => setDetail(i, "name", e.target.value)} />
                </div>
                <div className="col-span-6">
                  <input className={inputCls} placeholder="Giá trị (VD: Intel Core i5-1235U)" value={d.description ?? ""}
                    onChange={(e) => setDetail(i, "description", e.target.value)} />
                </div>
                <div className="col-span-1 pt-1">
                  <button type="button" onClick={() => removeDetail(i)}
                    className="text-red hover:text-red/70 text-lg leading-none">×</button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ── Hình ảnh ─────────────────────────────────────────── */}
      <section className="bg-white rounded-xl border border-gray-3 p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-semibold text-dark">Hình ảnh sản phẩm</h2>
          <button type="button" onClick={() => fileInputRef.current?.click()}
            className="text-sm text-blue hover:underline flex items-center gap-1">
            + Tải ảnh lên
          </button>
          <input ref={fileInputRef} type="file" accept="image/*" multiple
            className="hidden" onChange={handleFileChange} />
        </div>

        {/* Existing images */}
        {form.existingImages.length > 0 && (
          <div className="mb-4">
            <p className="text-xs text-dark-5 mb-2">Ảnh hiện tại (click để đánh dấu xoá):</p>
            <div className="flex flex-wrap gap-3">
              {form.existingImages.map((img, i) => (
                <div key={img.id} className="relative group">
                  <div className={`w-24 h-24 rounded-lg overflow-hidden border-2 transition-all ${img.toDelete ? "border-red opacity-40" : "border-gray-3"}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={img.url} alt={`img-${i}`} className="w-full h-full object-cover" />
                  </div>
                  <button type="button" onClick={() => toggleDeleteExisting(i)}
                    className={`absolute -top-2 -right-2 w-6 h-6 rounded-full text-xs font-bold transition-all
                      ${img.toDelete ? "bg-green text-white" : "bg-red text-white"}`}>
                    {img.toDelete ? "↩" : "×"}
                  </button>
                  {img.toDelete && (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="text-xs text-red font-bold">Xoá</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* New images */}
        {previewUrls.length > 0 && (
          <div>
            <p className="text-xs text-dark-5 mb-2">Ảnh mới sẽ tải lên:</p>
            <div className="flex flex-wrap gap-3">
              {previewUrls.map((url, i) => (
                <div key={i} className="relative group">
                  <div className="w-24 h-24 rounded-lg overflow-hidden border-2 border-blue">
                    <Image src={url} alt={`new-${i}`} width={96} height={96}
                      className="w-full h-full object-cover" />
                  </div>
                  <button type="button" onClick={() => removeNewImage(i)}
                    className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-red text-white text-xs font-bold">
                    ×
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {form.existingImages.length === 0 && previewUrls.length === 0 && (
          <button type="button" onClick={() => fileInputRef.current?.click()}
            className="w-full border-2 border-dashed border-gray-3 rounded-xl py-10 flex flex-col items-center gap-2 hover:border-blue hover:bg-blue/5 transition-colors">
            <span className="text-3xl">📷</span>
            <span className="text-sm text-dark-5">Nhấn để chọn ảnh sản phẩm</span>
            <span className="text-xs text-dark-5">PNG, JPG, WEBP — có thể chọn nhiều ảnh</span>
          </button>
        )}
      </section>

      {/* ── Error & Actions ──────────────────────────────────── */}
      {err && (
        <div className="bg-red-light-6 border border-red/20 rounded-xl px-4 py-3">
          <p className="text-sm text-red">{err}</p>
        </div>
      )}

      <div className="flex gap-3 justify-end pb-8">
        <button type="button" onClick={onCancel}
          className="px-6 py-2.5 border border-gray-3 rounded-lg text-sm text-dark hover:bg-gray-1 transition-colors">
          Huỷ bỏ
        </button>
        <button type="button" onClick={handleSubmit} disabled={saving}
          className="px-6 py-2.5 bg-blue text-white rounded-lg text-sm hover:bg-blue-dark transition-colors disabled:opacity-60">
          {saving ? "Đang lưu..." : submitLabel}
        </button>
      </div>
    </div>
  );
};

export default ProductForm;
