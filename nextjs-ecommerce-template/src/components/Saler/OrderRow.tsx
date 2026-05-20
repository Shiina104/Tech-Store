"use client";

import { Order } from "@/services/order.api";
import {
  STATUS_LABELS,
  STATUS_CLASS,
  PAYMENT_LABELS,
  PAYMENT_STATUS_CLASS,
  SHIPPING_LABELS,
  SHIPPING_STATUS_CLASS,
} from "./helpers";

const OrderRow = ({
  order,
  onSelect,
  selected,
}: {
  order: Order;
  onSelect: () => void;
  selected: boolean;
}) => (
  <div
    onClick={onSelect}
    className={`cursor-pointer border-t border-gray-3 py-4 px-5 hover:bg-gray-1 transition-colors ${
      selected ? "bg-blue/5 border-l-2 border-l-blue" : ""
    }`}
  >
    {/* Desktop row */}
    <div className="hidden md:flex items-center gap-4">
      <div className="w-[70px] shrink-0">
        <p className="text-custom-sm text-red font-medium">#{order.id}</p>
      </div>
      <div className="w-[110px] shrink-0">
        <p className="text-custom-sm text-dark">
          {new Date(order.created_at).toLocaleDateString("vi-VN")}
        </p>
      </div>
      <div className="flex-1">
        <p className="text-custom-sm text-dark truncate">
          {order.customer_display_name}
        </p>
        {order.customer_phone && (
          <p className="text-2xs text-dark-5">{order.customer_phone}</p>
        )}
      </div>
      <div className="w-[120px] shrink-0">
        <span
          className={`inline-block text-2xs py-0.5 px-2 rounded-[30px] ${
            STATUS_CLASS[order.status] || "text-dark bg-gray-2"
          }`}
        >
          {STATUS_LABELS[order.status] || order.status}
        </span>
      </div>
      <div className="w-[120px] shrink-0">
        <span
          className={`inline-block text-2xs py-0.5 px-2 rounded-[30px] ${
            SHIPPING_STATUS_CLASS[order.shipping_status] || "text-dark bg-gray-2"
          }`}
        >
          {SHIPPING_LABELS[order.shipping_status] || order.shipping_status}
        </span>
      </div>
      <div className="w-[120px] shrink-0">
        <span
          className={`inline-block text-2xs py-0.5 px-2 rounded-[30px] ${
            PAYMENT_STATUS_CLASS[order.payment_status] || "text-dark bg-gray-2"
          }`}
        >
          {PAYMENT_LABELS[order.payment_status] || order.payment_status}
        </span>
      </div>
      <div className="w-[100px] shrink-0 text-right">
        <p className="text-custom-sm text-dark font-medium">
          {Number(order.total_amount).toLocaleString("vi-VN")}đ
        </p>
      </div>
    </div>

    {/* Mobile row */}
    <div className="block md:hidden">
      <div className="flex justify-between items-start">
        <p className="text-custom-sm text-red font-medium">#{order.id}</p>
        <span
          className={`inline-block text-2xs py-0.5 px-2 rounded-[30px] ${
            STATUS_CLASS[order.status] || "text-dark bg-gray-2"
          }`}
        >
          {STATUS_LABELS[order.status] || order.status}
        </span>
      </div>
      <p className="text-custom-sm text-dark mt-1">{order.customer_display_name}</p>
      <p className="text-2xs text-dark-5 mt-0.5">
        {new Date(order.created_at).toLocaleDateString("vi-VN")} ·{" "}
        {Number(order.total_amount).toLocaleString("vi-VN")}đ
      </p>
    </div>
  </div>
);

export default OrderRow;
