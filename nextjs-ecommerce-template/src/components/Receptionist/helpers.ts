export const QUEUE_STATUS: Record<string, string> = {
  waiting: "Đang chờ",
  calling: "Đang gọi",
  serving: "Đang phục vụ",
  completed: "Hoàn thành",
  cancelled: "Đã hủy",
};

export const QUEUE_STATUS_CLASS: Record<string, string> = {
  waiting: "text-yellow-600 bg-yellow-50",
  calling: "text-blue-600 bg-blue-50",
  serving: "text-purple-600 bg-purple-50",
  completed: "text-green-600 bg-green-50",
  cancelled: "text-gray-500 bg-gray-100",
};

export const REPAIR_STATUS: Record<string, string> = {
  reception: "Tiếp nhận",
  repairing: "Đang sửa",
  completed: "Hoàn thành",
  cancelled: "Đã hủy",
};

export const REPAIR_STATUS_CLASS: Record<string, string> = {
  reception: "text-yellow-600 bg-yellow-50",
  repairing: "text-blue-600 bg-blue-50",
  completed: "text-green-600 bg-green-50",
  cancelled: "text-gray-500 bg-gray-100",
};

export const PAYMENT_STATUS: Record<string, string> = {
  unpaid: "Chưa thanh toán",
  paid: "Đã thanh toán",
  cancelled: "Đã hủy",
};

export function fmtTime(iso: string) {
  return new Date(iso).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
}

export function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString("vi-VN");
}

export function waitMins(iso: string) {
  return Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
}
