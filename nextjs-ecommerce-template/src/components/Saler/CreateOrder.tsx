"use client";
import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  createOrder,
  getBranches,
  Branch,
} from "@/services/order.api";
import { getStoredUser } from "@/services/auth.api";
import { searchCustomers, Customer } from "@/services/user.api";
import { fetchAllProducts, SimpleProduct } from "@/services/stock.api";
import CustomerSearchInput from "@/components/Customer/CustomerSearchInput";

type CartItem = { product: SimpleProduct; quantity: number };

const CreateOrderPage = () => {
  const router = useRouter();

  // Guard: saler only
  useEffect(() => {
    const user = getStoredUser();
    if (!user) {
      router.push("/signin");
    } else if (!["saler", "branch_manager", "admin"].includes(user.role)) {
      router.push("/");
    }
  }, [router]);

  // Customer
  const [customerQuery, setCustomerQuery] = useState("");
  const [customerResults, setCustomerResults] = useState<Customer[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [guestName, setGuestName] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [showCustDrop, setShowCustDrop] = useState(false);
  const custRef = useRef<HTMLDivElement>(null);

  // Products
  const [productQuery, setProductQuery] = useState("");
  const [productResults, setProductResults] = useState<SimpleProduct[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [showProdDrop, setShowProdDrop] = useState(false);
  const prodRef = useRef<HTMLDivElement>(null);

  // Order options
  const [deliveryMethod, setDeliveryMethod] = useState<"pickup" | "delivery">("pickup");
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "cod" | "bank_transfer">("cash");
  const [shippingAddress, setShippingAddress] = useState("");
  const [branches, setBranches] = useState<Branch[]>([]);
  const [pickupBranch, setPickupBranch] = useState<number | "">("");
  const [note, setNote] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Load branches once
  useEffect(() => {
    getBranches().then(setBranches).catch(() => {});
  }, []);

  // Product search debounce
  useEffect(() => {
    const t = setTimeout(() => {
      fetchAllProducts(productQuery || undefined).then((r) => {
        setProductResults(r);
        if (r.length > 0) setShowProdDrop(true);
      });
    }, 300);
    return () => clearTimeout(t);
  }, [productQuery]);

  const addToCart = (p: SimpleProduct) => {
    setCart((prev) => {
      const existing = prev.find((c) => c.product.id === p.id);
      if (existing) return prev.map((c) => c.product.id === p.id ? { ...c, quantity: c.quantity + 1 } : c);
      return [...prev, { product: p, quantity: 1 }];
    });
    setShowProdDrop(false);
    setProductQuery("");
  };

  const setQty = (productId: number, qty: number) => {
    if (qty < 1) return removeFromCart(productId);
    setCart((prev) => prev.map((c) => c.product.id === productId ? { ...c, quantity: qty } : c));
  };

  const removeFromCart = (productId: number) =>
    setCart((prev) => prev.filter((c) => c.product.id !== productId));

  const total = cart.reduce((s, c) => s + Number(c.product.selling_price) * c.quantity, 0);

  const custDisplayName = (c: Customer) =>
    [c.first_name, c.last_name].filter(Boolean).join(" ") || c.username;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) { setError("Vui lòng thêm ít nhất một sản phẩm."); return; }
    if (deliveryMethod === "delivery" && !shippingAddress.trim()) { setError("Vui lòng nhập địa chỉ giao hàng."); return; }
    if (deliveryMethod === "pickup" && !pickupBranch) { setError("Vui lòng chọn chi nhánh nhận."); return; }
    setError("");
    setLoading(true);
    try {
      const payload: Parameters<typeof createOrder>[0] = {
        items: cart.map((c) => ({ product: c.product.id, quantity: c.quantity, price: Number(c.product.selling_price) })),
        delivery_method: deliveryMethod,
        payment_method: paymentMethod,
        status: "accepted",
        note: note || undefined,
      };
      if (selectedCustomer) payload.customer = selectedCustomer.id;
      if (!selectedCustomer && guestName) payload.customer_name = guestName;
      if (!selectedCustomer && guestPhone) payload.customer_phone = guestPhone;
      if (deliveryMethod === "delivery") payload.shipping_address = shippingAddress;
      if (deliveryMethod === "pickup") payload.pickup_branch = Number(pickupBranch);
      const newOrder = await createOrder(payload);
      router.push(`/saler/order/${newOrder.id}`);
    } catch (err: unknown) {
      const axErr = err as { response?: { data?: Record<string, unknown> } };
      const data = axErr?.response?.data;
      if (data) {
        const msg = Object.values(data).flat().join(", ");
        setError(msg || "Tạo đơn hàng thất bại.");
      } else {
        setError("Tạo đơn hàng thất bại.");
      }
      setLoading(false);
    }
  };

  return (
    <section className="overflow-hidden py-10 bg-gray-2 min-h-screen">
      <div className="max-w-[860px] w-full mx-auto px-4 sm:px-8 xl:px-0">
        {/* Back button */}
        <button
          onClick={() => router.push("/saler")}
          className="mb-5 flex items-center gap-2 text-sm text-dark-5 hover:text-blue ease-out duration-200"
        >
          ← Quay lại danh sách đơn
        </button>

        <div className="bg-white rounded-[10px] shadow-1">
          {/* Header */}
          <div className="px-6 py-4 border-b border-gray-3">
            <h2 className="font-semibold text-dark text-lg">Tạo đơn hàng mới</h2>
          </div>

          <form onSubmit={handleSubmit} className="px-6 py-5 space-y-6">
            {/* ── Customer ── */}
            <div>
              <p className="text-xs font-semibold text-dark-5 uppercase mb-3">Khách hàng</p>

              {selectedCustomer ? (
                <div className="flex items-center gap-3 px-4 py-3 border border-blue rounded-[5px] bg-blue/5">
                  <div className="flex-1">
                    <p className="text-sm font-medium text-dark"><span className="text-blue font-medium">✓ #{selectedCustomer.id}</span> {custDisplayName(selectedCustomer)}</p>
                    <p className="text-xs text-dark-5">@{selectedCustomer.username}{selectedCustomer.phone ? ` · ${selectedCustomer.phone}` : ""}</p>
                  </div>
                  <button type="button" onClick={() => setSelectedCustomer(null)} className="text-dark-5 hover:text-red text-sm">✕ Bỏ chọn</button>
                </div>
              ) : (
                <div className="space-y-3">
                  <div ref={custRef} className="relative">
                    <CustomerSearchInput
                      onSelect={(c) => { setSelectedCustomer(c); setCustomerQuery(""); setCustomerResults([]); }}
                      initialName={customerQuery}
                    />
                  </div>
                  <p className="text-xs text-dark-5">Hoặc nhập thông tin khách vãng lai:</p>
                  <div className="grid grid-cols-2 gap-3">
                    <input value={guestName} onChange={(e) => setGuestName(e.target.value)}
                      placeholder="Họ tên khách"
                      className="border border-gray-3 rounded-[5px] px-3 py-2 text-sm focus:outline-none focus:border-blue" />
                    <input value={guestPhone} onChange={(e) => setGuestPhone(e.target.value)}
                      placeholder="Số điện thoại"
                      className="border border-gray-3 rounded-[5px] px-3 py-2 text-sm focus:outline-none focus:border-blue" />
                  </div>
                </div>
              )}
            </div>

            {/* ── Products ── */}
            <div>
              <p className="text-xs font-semibold text-dark-5 uppercase mb-3">Sản phẩm</p>

              <div ref={prodRef} className="relative mb-3">
                <input
                  type="text"
                  value={productQuery}
                  onChange={(e) => { setProductQuery(e.target.value); setShowProdDrop(true); }}
                  onFocus={() => { setShowProdDrop(true); if (!productQuery) fetchAllProducts().then(setProductResults); }}
                  placeholder="Tìm sản phẩm để thêm..."
                  className="w-full border border-gray-3 rounded-[5px] px-3 py-2 text-sm focus:outline-none focus:border-blue"
                />
                {showProdDrop && productResults.length > 0 && (
                  <div className="absolute z-20 top-full left-0 right-0 bg-white border border-gray-3 rounded-[5px] shadow-1 max-h-52 overflow-y-auto mt-0.5">
                    {productResults.map((p, i) => (
                      <button
                        key={`${p.id}-${i}`}
                        type="button"
                        onMouseDown={() => addToCart(p)}
                        className="w-full text-left px-4 py-2.5 hover:bg-gray-2 border-b border-gray-3 last:border-0 flex justify-between items-center"
                      >
                        <p className="text-sm text-dark">{p.name}</p>
                        <p className="text-sm font-medium text-blue shrink-0 ml-4">{Number(p.selling_price).toLocaleString("vi-VN")}đ</p>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {cart.length === 0 ? (
                <p className="text-sm text-dark-5 text-center py-4 border border-dashed border-gray-3 rounded-[5px]">Chưa có sản phẩm nào</p>
              ) : (
                <div className="space-y-2">
                  {cart.map((c) => (
                    <div key={c.product.id} className="flex items-center gap-3 px-4 py-3 border border-gray-3 rounded-[5px]">
                      <p className="text-sm text-dark flex-1">{c.product.name}</p>
                      <p className="text-sm text-dark-5 shrink-0">{Number(c.product.selling_price).toLocaleString("vi-VN")}đ</p>
                      <div className="flex items-center gap-1 shrink-0">
                        <button type="button" onClick={() => setQty(c.product.id, c.quantity - 1)}
                          className="w-7 h-7 flex items-center justify-center border border-gray-3 rounded text-dark hover:bg-gray-2">−</button>
                        <input
                          type="number" min="1" value={c.quantity}
                          onChange={(e) => setQty(c.product.id, parseInt(e.target.value) || 1)}
                          className="w-12 text-center border border-gray-3 rounded py-0.5 text-sm focus:outline-none"
                        />
                        <button type="button" onClick={() => setQty(c.product.id, c.quantity + 1)}
                          className="w-7 h-7 flex items-center justify-center border border-gray-3 rounded text-dark hover:bg-gray-2">+</button>
                      </div>
                      <p className="text-sm font-medium text-dark w-24 text-right shrink-0">
                        {(Number(c.product.selling_price) * c.quantity).toLocaleString("vi-VN")}đ
                      </p>
                      <button type="button" onClick={() => removeFromCart(c.product.id)}
                        className="text-dark-5 hover:text-red ml-1 shrink-0">✕</button>
                    </div>
                  ))}
                  <div className="flex justify-between items-center pt-2 font-semibold text-dark text-sm">
                    <span>Tổng cộng</span>
                    <span>{total.toLocaleString("vi-VN")}đ</span>
                  </div>
                </div>
              )}
            </div>

            {/* ── Delivery & Payment ── */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-dark-5 mb-1">Phương thức nhận hàng</label>
                <select value={deliveryMethod} onChange={(e) => setDeliveryMethod(e.target.value as "pickup" | "delivery")}
                  className="w-full border border-gray-3 rounded-[5px] px-3 py-2 text-sm focus:outline-none focus:border-blue">
                  <option value="pickup">Nhận tại quầy</option>
                  <option value="delivery">Giao hàng</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-dark-5 mb-1">Phương thức thanh toán</label>
                <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value as "cash" | "cod" | "bank_transfer")}
                  className="w-full border border-gray-3 rounded-[5px] px-3 py-2 text-sm focus:outline-none focus:border-blue">
                  <option value="cash">Tiền mặt</option>
                  <option value="bank_transfer">Chuyển khoản</option>
                  <option value="cod">COD</option>
                </select>
              </div>

              {deliveryMethod === "pickup" && (
                <div className="sm:col-span-2">
                  <label className="block text-xs text-dark-5 mb-1">Chi nhánh nhận *</label>
                  <select required value={pickupBranch} onChange={(e) => setPickupBranch(Number(e.target.value))}
                    className="w-full border border-gray-3 rounded-[5px] px-3 py-2 text-sm focus:outline-none focus:border-blue">
                    <option value="">-- Chọn chi nhánh --</option>
                    {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                  </select>
                </div>
              )}

              {deliveryMethod === "delivery" && (
                <div className="sm:col-span-2">
                  <label className="block text-xs text-dark-5 mb-1">Địa chỉ giao hàng *</label>
                  <input required value={shippingAddress} onChange={(e) => setShippingAddress(e.target.value)}
                    placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/TP..."
                    className="w-full border border-gray-3 rounded-[5px] px-3 py-2 text-sm focus:outline-none focus:border-blue" />
                </div>
              )}

              <div className="sm:col-span-2">
                <label className="block text-xs text-dark-5 mb-1">Ghi chú</label>
                <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2}
                  placeholder="Ghi chú cho đơn hàng..."
                  className="w-full border border-gray-3 rounded-[5px] px-3 py-2 text-sm focus:outline-none focus:border-blue resize-none" />
              </div>
            </div>

            {error && <p className="text-red text-sm">{error}</p>}

            <div className="flex gap-3 pt-1 pb-2">
              <button type="submit" disabled={loading}
                className="flex-1 py-2.5 bg-blue text-white rounded-[5px] font-medium hover:bg-blue-dark disabled:opacity-60 ease-out duration-200">
                {loading ? "Đang tạo..." : "✔ Tạo đơn hàng"}
              </button>
              <button type="button" onClick={() => router.push("/saler")}
                className="flex-1 py-2.5 border border-gray-3 text-dark rounded-[5px] hover:bg-gray-2 ease-out duration-200">
                Hủy
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
};

export default CreateOrderPage;
