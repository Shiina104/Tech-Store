"use client";

import { useRouter, useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { getStoredUser } from "@/services/auth.api";
import { adminGetProduct, adminUpdateProduct, AdminProduct } from "@/services/admin.api";
import ProductForm, { productToFormState } from "@/components/Admin/ProductForm";
import Breadcrumb from "@/components/Common/Breadcrumb";
  
export default function EditProductPage() {
  const router = useRouter();
  const params = useParams();
  const id = Number(params.id);

  const [product, setProduct] = useState<AdminProduct | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    const u = getStoredUser();
    if (!u || u.role !== "admin") { router.replace("/"); return; }
    if (!id) { setNotFound(true); setLoading(false); return; }

    adminGetProduct(id)
      .then(setProduct)
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [id, router]);

  const handleSubmit = async (fd: FormData) => {
    await adminUpdateProduct(id, fd);
    router.push("/admin?tab=products");
  };

  if (loading) {
    return (
      <div className="bg-gray-2 min-h-screen flex items-center justify-center">
        <p className="text-dark-5">Đang tải...</p>
      </div>
    );
  }

  if (notFound || !product) {
    return (
      <div className="bg-gray-2 min-h-screen flex flex-col items-center justify-center gap-3">
        <p className="text-dark font-medium">Không tìm thấy sản phẩm</p>
        <button onClick={() => router.back()} className="text-blue text-sm hover:underline">← Quay lại</button>
      </div>
    );
  }

  return (
    <main>
      <Breadcrumb title={"Sửa sản phẩm"} pages={["products", `#${product.id}`]} />
      <section className="overflow-hidden py-20 bg-gray-2">
        <div className="bg-gray-2 min-h-screen py-10">
          <div className="max-w-3xl w-full mx-auto px-4">
            <div className="flex items-center gap-3 mb-6">
              <button onClick={() => router.back()}
                className="text-dark-5 hover:text-blue text-sm flex items-center gap-1">
                ← Quay lại
              </button>
              <div>
                <h1 className="text-xl font-bold text-dark">Sửa sản phẩm</h1>
                <p className="text-xs text-dark-5">#{product.id} — {product.name}</p>
              </div>
            </div>
            <ProductForm
              initialState={productToFormState(product)}
              onSubmit={handleSubmit}
              submitLabel="Lưu thay đổi"
              onCancel={() => router.back()}
            />
          </div>
        </div>
      </section>
    </main>
  );
}
