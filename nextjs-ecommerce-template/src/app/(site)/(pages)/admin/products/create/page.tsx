"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { getStoredUser } from "@/services/auth.api";
import { adminCreateProduct } from "@/services/admin.api";
import ProductForm, { emptyFormState } from "@/components/Admin/ProductForm";

export default function CreateProductPage() {
  const router = useRouter();

  useEffect(() => {
    const u = getStoredUser();
    if (!u || u.role !== "admin") router.replace("/");
  }, [router]);

  const handleSubmit = async (fd: FormData) => {
    await adminCreateProduct(fd);
    router.push("/admin?tab=products");
  };

  return (
    <main>
      <div className="bg-gray-2 min-h-screen py-10">
        <div className="max-w-3xl w-full mx-auto px-4">
          <div className="flex items-center gap-3 mb-6">
            <button onClick={() => router.back()}
              className="text-dark-5 hover:text-blue text-sm flex items-center gap-1">
              ← Quay lại
            </button>
            <h1 className="text-xl font-bold text-dark">Thêm sản phẩm mới</h1>
          </div>
          <ProductForm
            initialState={emptyFormState()}
            onSubmit={handleSubmit}
            submitLabel="Tạo sản phẩm"
            onCancel={() => router.back()}
          />
        </div>
      </div>
    </main>
  );
}
