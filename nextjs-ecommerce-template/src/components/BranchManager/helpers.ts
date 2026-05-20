export const fmtMoney = (v: number | string) =>
  Number(v).toLocaleString("vi-VN") + "đ";

export const fmtDate = (s: string) =>
  new Date(s).toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });

export const EMPLOYMENT_STATUS_MAP: Record<string, string> = {
  working: "Đang làm",
  resigned: "Đã nghỉ",
  suspended: "Đình chỉ",
  maternity_leave: "Nghỉ thai sản",
};

export const EMPLOYMENT_STATUS_CLASS: Record<string, string> = {
  working: "text-green-700 bg-green-50",
  resigned: "text-gray-500 bg-gray-100",
  suspended: "text-red-600 bg-red-50",
  maternity_leave: "text-yellow-700 bg-yellow-50",
};

export const ROLE_MAP: Record<string, string> = {
  saler: "Bán hàng",
  receptionist: "Lễ tân",
  technician: "Kỹ thuật viên",
  branch_manager: "Quản lý chi nhánh",
};

export const REPAIR_STATUS_MAP: Record<string, string> = {
  reception: "Tiếp nhận",
  repairing: "Đang sửa",
  completed: "Hoàn thành",
  cancelled: "Đã hủy",
};

export const CHANGE_TYPE_MAP: Record<string, string> = {
  import: "Nhập hàng",
  export: "Xuất hàng",
  transfer_in: "Điều chuyển nhận",
  transfer_out: "Điều chuyển gửi",
  sale: "Bán hàng",
  sale_cancel: "Hủy đơn hoàn kho",
  manual: "Cập nhật thủ công",
};

export const MONTH_LABELS = [
  "T1","T2","T3","T4","T5","T6","T7","T8","T9","T10","T11","T12",
];
