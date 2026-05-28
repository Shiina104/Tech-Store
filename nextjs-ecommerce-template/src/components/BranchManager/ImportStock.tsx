"use client";
import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { getStoredUser } from "@/services/auth.api";
import {
  importStock,
  updateStock,
  fetchBranchStocks,
  fetchAllProducts,
  SimpleProduct,
  ProductStock,
} from "@/services/stock.api";

type Props = {
  productId?: number;
  productName?: string;
  currentQty?: number;
};

const ImportStock = ({ productId, productName, currentQty }: Props) => {
  const router = useRouter();
  const currentUser = getStoredUser();
  const branchId = currentUser?.staff_profile?.branch as number | undefined;

  const [products, setProducts] = useState<SimpleProduct[]>([]);
  const [selectedProductId, setSelectedProductId] = useState<number | "">(productId ?? "");
  const [selectedProductName, setSelectedProductName] = useState(productName ?? "");
  const [currentStock, setCurrentStock] = useState<ProductStock | null>(null);
  const [stockLoading, setStockLoading] = useState(false);
  const [productSearch, setProductSearch] = useState("");
  const [searching, setSearching] = useState(false);
  const [quantity, setQuantity] = useState("");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");

  const searchRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const u = getStoredUser();
    if (!u || !["branch_manager", "admin"].includes(u.role)) {
      router.replace("/");
    }
  }, [router]);

  // Load stock for pre-filled productId
  useEffect(() => {
    if (!productId || !branchId) return;
    loadStock(productId);
  }, [productId, branchId]); // eslint-disable-line react-hooks/exhaustive-deps

  const loadStock = async (pid: number) => {
    if (!branchId) return;
    setStockLoading(true);
    try {
      const data = await fetchBranchStocks({ product_id: String(pid), branch_id: String(branchId) });
      setCurrentStock(data.length > 0 ? data[0] : null);
    } finally {
      setStockLoading(false);
    }
  };

  // Debounced product search (only when no product pre-filled)
  useEffect(() => {
    if (productId) return;
    if (searchRef.current) clearTimeout(searchRef.current);
    setSearching(true);
    searchRef.current = setTimeout(() => {
      fetchAllProducts(productSearch || undefined)
        .then(setProducts)
        .finally(() => setSearching(false));
    }, 300);
  }, [productSearch, productId]);

  const handleSelectProduct = (pid: number, name: string) => {
    setSelectedProductId(pid);
    setSelectedProductName(name);
    setCurrentStock(null);
    loadStock(pid);
  };

  const handleAction = async (mode: "import" | "update") => {
    const pid = Number(selectedProductId) || productId;
    if (!pid) { setError("Vui lòng chọn sản phẩm."); return; }
    if (quantity === "" || Number(quantity) < 0) { setError("Số lượng không hợp lệ."); return; }
    if (!branchId) { setError("Không xác định được chi nhánh."); return; }
    setError("");
    setLoading(true);
    try {
      if (mode === "import") {
        await importStock(pid, Number(quantity), note, branchId);
        setMsg(`Đã nhập thêm ${quantity} sản phẩm vào kho!`);
      } else {
        await updateStock(pid, Number(quantity), note, branchId);
        setMsg("Đã cập nhật tồn kho thành công!");
      }
      // Refresh stock display
      await loadStock(pid);
      setQuantity("");
      setNote("");
      setTimeout(() => setMsg(""), 3000);
    } catch {
      setError("Thao tác thất bại. Vui lòng thử lại.");
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "w-full border border-gray-3 rounded-md px-3 py-2 text-sm focus:outline-none focus:border-blue";

  const resolvedPid = Number(selectedProductId) || productId;

  return (
    <section className="py-10 bg-gray-2 min-h-screen">
      <div className="max-w-[560px] mx-auto px-4 sm:px-6">
        <div className="flex items-center gap-3 mb-6">
          <button
            onClick={() => router.push("/branch-manager")}
            className="text-sm text-gray-500 hover:text-dark"
          >
            ← Quay lại
          </button>
        </div>

        <div className="bg-white rounded-xl border border-gray-3 p-6">
          <h1 className="text-xl font-bold text-dark mb-5">Quản lý tồn kho</h1>

          {msg && (
            <div className="mb-4 px-4 py-3 rounded-lg bg-green-50 text-green-700 text-sm">{msg}</div>
          )}
          {error && (
            <div className="mb-4 px-4 py-3 rounded-lg bg-red-50 text-red-600 text-sm">{error}</div>
          )}

          <div className="space-y-4">
            {/* Product selection */}
            {!productId ? (
              <div>
                <label className="block text-sm font-medium text-dark mb-1">Tìm sản phẩm</label>
                <input
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  placeholder="Gõ tên sản phẩm để tìm..."
                  className={inputClass}
                />
                {searching && <p className="text-xs text-gray-400 mt-1">Đang tìm...</p>}
                {products.length > 0 && (
                  <select
                    value={selectedProductId}
                    onChange={(e) => {
                      const pid = Number(e.target.value);
                      const name = products.find((p) => p.id === pid)?.name ?? "";
                      handleSelectProduct(pid, name);
                    }}
                    className={`${inputClass} mt-2`}
                  >
                    <option value="">-- Chọn sản phẩm --</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                )}
                {selectedProductName && (
                  <p className="text-xs text-blue mt-1 font-medium">✓ {selectedProductName}</p>
                )}
              </div>
            ) : (
              <div className="px-4 py-3 rounded-lg bg-gray-1 border border-gray-3 text-sm">
                <p className="text-gray-500 text-xs mb-0.5">Sản phẩm</p>
                <p className="font-semibold text-dark">{productName}</p>
              </div>
            )}

            {/* Current stock info */}
            {resolvedPid && (
              <div className="px-4 py-3 rounded-lg border text-sm">
                {stockLoading ? (
                  <p className="text-gray-400">Đang tải tồn kho...</p>
                ) : currentStock ? (
                  <div className="flex items-center justify-between">
                    <span className="text-gray-500">Tồn kho hiện tại</span>
                    <span className="text-2xl font-black text-dark">{currentStock.quantity}</span>
                  </div>
                ) : currentQty !== undefined ? (
                  <div className="flex items-center justify-between">
                    <span className="text-gray-500">Tồn kho hiện tại</span>
                    <span className="text-2xl font-black text-dark">{currentQty}</span>
                  </div>
                ) : (
                  <p className="text-gray-400 text-xs">Chưa có tồn kho tại chi nhánh này — sẽ tạo mới khi nhập.</p>
                )}
              </div>
            )}

            {/* Quantity input */}
            <div>
              <label className="block text-sm font-medium text-dark mb-1">Số lượng</label>
              <input
                type="number"
                min="0"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                placeholder="Nhập số lượng..."
                className={inputClass}
              />
              {(currentStock || currentQty !== undefined) && quantity !== "" && (
                <div className="flex gap-4 mt-1.5 text-xs">
                  <span className="text-green-600">
                    Sau nhập: <strong>{(currentStock?.quantity ?? currentQty ?? 0) + Number(quantity)}</strong>
                  </span>
                  <span className="text-gray-500">
                    Sau cập nhật: <strong>{Number(quantity)}</strong>
                  </span>
                </div>
              )}
            </div>

            {/* Note */}
            <div>
              <label className="block text-sm font-medium text-dark mb-1">Ghi chú</label>
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Lý do nhập / ghi chú..."
                className={inputClass}
              />
            </div>

            {/* Actions */}
            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                disabled={loading || !resolvedPid || quantity === ""}
                onClick={() => handleAction("import")}
                className="bg-blue text-white py-2.5 rounded-lg font-medium hover:bg-blue-dark disabled:opacity-60 transition-colors"
              >
                {loading ? "Đang lưu..." : `📦 Nhập hàng (+${quantity || 0})`}
              </button>
              <button
                type="button"
                disabled={loading || !resolvedPid || quantity === ""}
                onClick={() => handleAction("update")}
                className="border border-gray-3 bg-white text-dark py-2.5 rounded-lg font-medium hover:bg-gray-1 disabled:opacity-60 transition-colors"
              >
                {loading ? "Đang lưu..." : `✏️ Cập nhật (=${quantity || 0})`}
              </button>
            </div>
            <button
              type="button"
              onClick={() => router.push("/branch-manager")}
              className="w-full border border-gray-3 py-2 rounded-lg text-sm text-gray-500 hover:bg-gray-1"
            >
              Hủy
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ImportStock;