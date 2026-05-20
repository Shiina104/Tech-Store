"use client";
import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Breadcrumb from "../Common/Breadcrumb";
import { getStoredUser } from "@/services/auth.api";
import { getMyCart, CartApiResponse } from "@/services/cart.api";
import {
  createOrder,
  getBranches,
  Branch,
  CreateOrderPayload,
} from "@/services/order.api";

const Checkout = () => {
  const router = useRouter();

  const [cart, setCart] = useState<CartApiResponse | null>(null);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  // Form state
  const [deliveryMethod, setDeliveryMethod] = useState<"delivery" | "pickup">("delivery");
  const [shippingAddress, setShippingAddress] = useState("");
  const [pickupBranch, setPickupBranch] = useState<number | "">("");
  const [paymentMethod, setPaymentMethod] = useState<"cod" | "bank_transfer" | "cash">("cod");
  const [note, setNote] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");

  useEffect(() => {
    const user = getStoredUser();
    if (!user) {
      router.push("/signin?redirect=/checkout");
      return;
    }
    setCustomerName(`${user.first_name || ""} ${user.last_name || ""}`.trim() || user.username);
    setCustomerPhone(user.phone || "");
    if (user.address) {
      setShippingAddress(user.address);
    }

    Promise.all([
      getMyCart().catch(() => null),
      getBranches().catch(() => []),
    ]).then(([cartData, branchData]) => {
      setCart(cartData);
      setBranches(branchData);
      setLoading(false);
    });
  }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (deliveryMethod === "delivery" && !shippingAddress.trim()) {
      setError("Vui lòng nhập địa chỉ giao hàng.");
      return;
    }
    if (deliveryMethod === "pickup" && !pickupBranch) {
      setError("Vui lòng chọn chi nhánh nhận hàng.");
      return;
    }

    setSubmitting(true);
    try {
      const payload: CreateOrderPayload = {
        from_cart: true,
        delivery_method: deliveryMethod,
        payment_method: paymentMethod,
        note: note.trim() || undefined,
      };
      if (deliveryMethod === "delivery") {
        payload.shipping_address = shippingAddress.trim();
      } else {
        payload.pickup_branch = pickupBranch as number;
      }

      const order = await createOrder(payload);
      router.push(`/my-orders/${order.id}?success=1`);
    } catch (err: any) {
      const msg =
        err?.response?.data?.detail ||
        err?.response?.data?.non_field_errors?.[0] ||
        "Đặt hàng thất bại. Vui lòng thử lại.";
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <>
        <Breadcrumb title={"Thanh toán"} pages={["checkout"]} />
        <div className="py-20 text-center text-dark-5">Đang tải...</div>
      </>
    );
  }

  if (!cart || cart.items.length === 0) {
    return (
      <>
        <Breadcrumb title={"Thanh toán"} pages={["checkout"]} />
        <div className="py-20 text-center">
          <p className="text-dark mb-4">Giỏ hàng của bạn đang trống.</p>
          <a href="/shop-with-sidebar" className="text-blue underline">
            Tiếp tục mua sắm
          </a>
        </div>
      </>
    );
  }

  return (
    <>
      <Breadcrumb title={"Thanh toán"} pages={["checkout"]} />
      <section className="overflow-hidden py-20 bg-gray-2">
        <div className="max-w-[1170px] w-full mx-auto px-4 sm:px-8 xl:px-0">
          <form onSubmit={handleSubmit}>
            <div className="flex flex-col lg:flex-row gap-7.5 xl:gap-11">
              {/* Left column */}
              <div className="lg:max-w-[670px] w-full">
                {/* Customer info */}
                <div className="bg-white shadow-1 rounded-[10px] p-4 sm:p-8.5">
                  <h2 className="font-medium text-dark text-xl sm:text-2xl mb-5.5">
                    Thông tin người đặt
                  </h2>
                  <div className="flex flex-col sm:flex-row gap-5 mb-5">
                    <div className="w-full">
                      <label className="block mb-2.5 text-sm">Họ và tên</label>
                      <input
                        type="text"
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        className="rounded-md border border-gray-3 bg-gray-1 w-full py-2.5 px-5 outline-none duration-200 focus:border-transparent focus:ring-2 focus:ring-blue/20"
                      />
                    </div>
                    <div className="w-full">
                      <label className="block mb-2.5 text-sm">Số điện thoại</label>
                      <input
                        type="text"
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                        className="rounded-md border border-gray-3 bg-gray-1 w-full py-2.5 px-5 outline-none duration-200 focus:border-transparent focus:ring-2 focus:ring-blue/20"
                      />
                    </div>
                  </div>
                </div>

                {/* Delivery method */}
                <div className="bg-white shadow-1 rounded-[10px] p-4 sm:p-8.5 mt-7.5">
                  <h2 className="font-medium text-dark text-xl sm:text-2xl mb-5.5">
                    Phương thức nhận hàng
                  </h2>
                  <div className="flex flex-col gap-4">
                    <label className="flex cursor-pointer select-none items-center gap-4">
                      <div className="relative">
                        <input
                          type="radio"
                          name="deliveryMethod"
                          className="sr-only"
                          checked={deliveryMethod === "delivery"}
                          onChange={() => setDeliveryMethod("delivery")}
                        />
                        <div
                          className={`flex h-4 w-4 items-center justify-center rounded-full ${
                            deliveryMethod === "delivery"
                              ? "border-4 border-blue"
                              : "border border-gray-4"
                          }`}
                        />
                      </div>
                      <span className="text-dark">Giao hàng tận nơi</span>
                    </label>

                    <label className="flex cursor-pointer select-none items-center gap-4">
                      <div className="relative">
                        <input
                          type="radio"
                          name="deliveryMethod"
                          className="sr-only"
                          checked={deliveryMethod === "pickup"}
                          onChange={() => setDeliveryMethod("pickup")}
                        />
                        <div
                          className={`flex h-4 w-4 items-center justify-center rounded-full ${
                            deliveryMethod === "pickup"
                              ? "border-4 border-blue"
                              : "border border-gray-4"
                          }`}
                        />
                      </div>
                      <span className="text-dark">Nhận tại cửa hàng</span>
                    </label>
                  </div>

                  {deliveryMethod === "delivery" && (
                    <div className="mt-5">
                      <label className="block mb-2.5 text-sm">
                        Địa chỉ giao hàng <span className="text-red">*</span>
                      </label>
                      <input
                        type="text"
                        value={shippingAddress}
                        onChange={(e) => setShippingAddress(e.target.value)}
                        placeholder="Số nhà, tên đường, phường/xã, quận/huyện, tỉnh/thành phố"
                        className="rounded-md border border-gray-3 bg-gray-1 placeholder:text-dark-5 w-full py-2.5 px-5 outline-none duration-200 focus:border-transparent focus:ring-2 focus:ring-blue/20"
                      />
                    </div>
                  )}

                  {deliveryMethod === "pickup" && (
                    <div className="mt-5">
                      <label className="block mb-2.5 text-sm">
                        Chọn chi nhánh <span className="text-red">*</span>
                      </label>
                      <select
                        value={pickupBranch}
                        onChange={(e) => setPickupBranch(e.target.value ? Number(e.target.value) : "")}
                        className="rounded-md border border-gray-3 bg-gray-1 w-full py-2.5 px-5 outline-none duration-200 focus:border-transparent focus:ring-2 focus:ring-blue/20"
                      >
                        <option value="">-- Chọn chi nhánh --</option>
                        {branches.map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.name} — {b.address}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                {/* Payment method */}
                <div className="bg-white shadow-1 rounded-[10px] p-4 sm:p-8.5 mt-7.5">
                  <h2 className="font-medium text-dark text-xl sm:text-2xl mb-5.5">
                    Phương thức thanh toán
                  </h2>
                  <div className="flex flex-col gap-4">
                    <label className="flex cursor-pointer select-none items-center gap-4">
                      <div className="relative">
                        <input type="radio" name="paymentMethod" className="sr-only"
                          checked={paymentMethod === "cod"}
                          onChange={() => setPaymentMethod("cod")}
                        />
                        <div className={`flex h-4 w-4 items-center justify-center rounded-full ${paymentMethod === "cod" ? "border-4 border-blue" : "border border-gray-4"}`} />
                      </div>
                      <span className="text-dark">Thanh toán khi nhận hàng (COD)</span>
                    </label>

                    <label className="flex cursor-pointer select-none items-center gap-4">
                      <div className="relative">
                        <input type="radio" name="paymentMethod" className="sr-only"
                          checked={paymentMethod === "bank_transfer"}
                          onChange={() => setPaymentMethod("bank_transfer")}
                        />
                        <div className={`flex h-4 w-4 items-center justify-center rounded-full ${paymentMethod === "bank_transfer" ? "border-4 border-blue" : "border border-gray-4"}`} />
                      </div>
                      <span className="text-dark">Chuyển khoản ngân hàng</span>
                    </label>

                    {deliveryMethod === "pickup" && (
                      <label className="flex cursor-pointer select-none items-center gap-4">
                        <div className="relative">
                          <input type="radio" name="paymentMethod" className="sr-only"
                            checked={paymentMethod === "cash"}
                            onChange={() => setPaymentMethod("cash")}
                          />
                          <div className={`flex h-4 w-4 items-center justify-center rounded-full ${paymentMethod === "cash" ? "border-4 border-blue" : "border border-gray-4"}`} />
                        </div>
                        <span className="text-dark">Thanh toán tiền mặt tại quầy</span>
                      </label>
                    )}
                  </div>
                </div>

                {/* Notes */}
                <div className="bg-white shadow-1 rounded-[10px] p-4 sm:p-8.5 mt-7.5">
                  <label htmlFor="notes" className="block mb-2.5 font-medium text-dark">
                    Ghi chú đơn hàng (tuỳ chọn)
                  </label>
                  <textarea
                    id="notes"
                    rows={4}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Ghi chú về đơn hàng, ví dụ: thời gian giao hàng, yêu cầu đặc biệt..."
                    className="rounded-md border border-gray-3 bg-gray-1 placeholder:text-dark-5 w-full p-5 outline-none duration-200 focus:border-transparent focus:shadow-input focus:ring-2 focus:ring-blue/20"
                  />
                </div>
              </div>

              {/* Right column — order summary */}
              <div className="max-w-[455px] w-full">
                <div className="bg-white shadow-1 rounded-[10px]">
                  <div className="border-b border-gray-3 py-5 px-4 sm:px-8.5">
                    <h3 className="font-medium text-xl text-dark">Đơn hàng của bạn</h3>
                  </div>
                  <div className="pt-2.5 pb-8.5 px-4 sm:px-8.5">
                    <div className="flex items-center justify-between py-5 border-b border-gray-3">
                      <h4 className="font-medium text-dark">Sản phẩm</h4>
                      <h4 className="font-medium text-dark text-right">Thành tiền</h4>
                    </div>

                    {cart.items.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between py-4 border-b border-gray-3 gap-4"
                      >
                        <p className="text-dark text-sm">
                          {item.product_name}{" "}
                          <span className="text-dark-5">x{item.quantity}</span>
                        </p>
                        <p className="text-dark text-sm text-right whitespace-nowrap">
                          {Number(item.subtotal).toLocaleString("vi-VN")} VND
                        </p>
                      </div>
                    ))}

                    <div className="flex items-center justify-between pt-5">
                      <p className="font-medium text-lg text-dark">Tổng cộng</p>
                      <p className="font-medium text-lg text-dark text-right">
                        {Number(cart.total_amount).toLocaleString("vi-VN")} VND
                      </p>
                    </div>
                  </div>
                </div>

                {error && (
                  <div className="mt-4 p-4 bg-red-light-6 text-red rounded-md text-sm">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full flex justify-center font-medium text-white bg-blue py-3 px-6 rounded-md ease-out duration-200 hover:bg-blue-dark mt-7.5 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {submitting ? "Đang xử lý..." : "Đặt hàng"}
                </button>
              </div>
            </div>
          </form>
        </div>
      </section>
    </>
  );
};

export default Checkout;
