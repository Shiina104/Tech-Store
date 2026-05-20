export const STATUS_LABELS: Record<string, string> = {
  pending: "Chờ xác nhận",
  accepted: "Đã xác nhận",
  rejected: "Bị từ chối",
  completed: "Hoàn thành",
  cancelled: "Đã huỷ",
};

export const STATUS_CLASS: Record<string, string> = {
  pending: "text-yellow bg-yellow-light-4",
  accepted: "text-blue bg-blue/10",
  rejected: "text-red bg-red-light-6",
  completed: "text-green bg-green-light-6",
  cancelled: "text-dark-5 bg-gray-2",
};

export const PAYMENT_LABELS: Record<string, string> = {
  unpaid: "Chưa thanh toán",
  paid: "Đã thanh toán",
  cancelled: "Đã huỷ",
};

export const PAYMENT_STATUS_CLASS: Record<string, string> = {
  unpaid: "text-yellow bg-yellow-light-4",
  paid: "text-green bg-green-light-6",
  cancelled: "text-red bg-red-light-6",
};

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  cod: "COD",
  bank_transfer: "Chuyển khoản",
  cash: "Tiền mặt",
};

export const DELIVERY_LABELS: Record<string, string> = {
  delivery: "Giao hàng",
  pickup: "Nhận tại quầy",
};

export const SHIPPING_LABELS: Record<string, string> = {
  pending: "Chờ xử lý",
  packing: "Đang đóng gói",
  shipping: "Đang vận chuyển",
  delivered: "Đã giao hàng",
  failed: "Giao hàng thất bại",
};

export const SHIPPING_STATUS_CLASS: Record<string, string> = {
  pending: "text-yellow bg-yellow-light-4",
  packing: "text-blue bg-blue/10",
  shipping: "text-red bg-red-light-6",
  delivered: "text-green bg-green-light-6",
  failed: "text-dark-5 bg-gray-2",
};
