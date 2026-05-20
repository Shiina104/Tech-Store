"use client";
import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  StaffProfile,
  UpdateStaffPayload,
  fetchStaffById,
  updateStaff,
  resetStaffPassword,
  deactivateStaff,
  activateStaff,
} from "@/services/staff.api";
import { getStoredUser } from "@/services/auth.api";

const EMPLOYMENT_STATUS_MAP: Record<string, string> = {
  working: "Đang làm",
  resigned: "Đã nghỉ",
  suspended: "Đình chỉ",
  maternity_leave: "Nghỉ thai sản",
};
const EMPLOYMENT_STATUS_CLASS: Record<string, string> = {
  working: "text-green-700 bg-green-50",
  resigned: "text-gray-500 bg-gray-100",
  suspended: "text-red-600 bg-red-50",
  maternity_leave: "text-yellow-700 bg-yellow-50",
};

type Props = { staffId: number };

const EditStaff = ({ staffId }: Props) => {
  const router = useRouter();
  const [staff, setStaff] = useState<StaffProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showPasswordInput, setShowPasswordInput] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [form, setForm] = useState<UpdateStaffPayload>({});

  const set = (k: keyof UpdateStaffPayload, v: string) =>
    setForm((f) => ({ ...f, [k]: v }));

  const inputClass =
    "w-full border border-gray-3 rounded-md px-3 py-2 text-sm focus:outline-none focus:border-blue";
  const labelClass = "block text-sm font-medium text-dark mb-1";

  useEffect(() => {
    const u = getStoredUser();
    if (!u || !["branch_manager", "admin"].includes(u.role)) {
      router.replace("/");
      return;
    }
    fetchStaffById(staffId)
      .then((s) => {
        setStaff(s);
        setForm({
          email: s.user_email ?? "",
          phone: s.user_phone ?? "",
          full_name: s.full_name ?? "",
          role: s.user_role,
          gender: s.gender ?? "other",
          employment_status: s.employment_status,
          department: s.department ?? "",
          birthday: s.birthday ?? "",
          address: s.address ?? "",
          hire_date: s.hire_date ?? "",
          working_methods: s.working_methods ?? "",
          base_salary: s.base_salary ?? "",
          allowance: s.allowance ?? "",
          bonus: s.bonus ?? "",
          work_shift: s.work_shift ?? "",
          working_start_time: s.working_start_time ?? "",
          working_end_time: s.working_end_time ?? "",
        });
      })
      .catch(() => setError("Không tìm thấy nhân viên."))
      .finally(() => setLoading(false));
  }, [staffId, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setMsg("");
    try {
      // Strip empty strings — Django rejects "" for date/time/decimal fields
      const payload = Object.fromEntries(
        Object.entries(form).filter(([, v]) => v !== "" && v !== undefined),
      ) as UpdateStaffPayload;
      await updateStaff(staffId, payload);
      setMsg("Đã lưu thay đổi.");
      setTimeout(() => setMsg(""), 3000);
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: Record<string, string[]> } };
      const detail = axiosErr?.response?.data
        ? Object.values(axiosErr.response.data).flat().join(", ")
        : "";
      setError(detail ? `Lỗi: ${detail}` : "Không thể cập nhật thông tin.");
    } finally {
      setSaving(false);
    }
  };

  const handleResetPassword = async () => {
    if (!newPassword || newPassword.length < 6) {
      setError("Mật khẩu mới phải ít nhất 6 ký tự.");
      return;
    }
    if (!confirm(`Đặt lại mật khẩu của ${staff?.full_name ?? staff?.user_username}?`)) return;
    setActionLoading(true);
    setError("");
    try {
      await resetStaffPassword(staffId, newPassword);
      setMsg("Đã đặt lại mật khẩu.");
      setNewPassword("");
      setShowPasswordInput(false);
    } catch {
      setError("Không thể đặt lại mật khẩu.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleToggleActive = async () => {
    if (!staff) return;
    const action = staff.active ? "vô hiệu hóa" : "kích hoạt lại";
    if (!confirm(`Bạn có chắc muốn ${action} tài khoản này?`)) return;
    setActionLoading(true);
    setError("");
    try {
      if (staff.active) {
        await deactivateStaff(staffId);
        // Queryset filters active=True, so refetch would 404 — update locally instead
        setStaff((prev) => prev ? { ...prev, active: false, employment_status: "suspended" } : prev);
        setMsg("Đã vô hiệu hóa tài khoản.");
      } else {
        await activateStaff(staffId);
        // Staff is active again, safe to refetch
        const updated = await fetchStaffById(staffId);
        setStaff(updated);
        setMsg("Đã kích hoạt tài khoản.");
      }
    } catch {
      setError("Không thể thực hiện thao tác này.");
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return <div className="py-20 text-center text-gray-400 text-sm">Đang tải...</div>;
  }
  if (!staff) {
    return <div className="py-20 text-center text-red-500 text-sm">{error || "Không tìm thấy nhân viên."}</div>;
  }

  return (
    <section className="py-10 bg-gray-2 min-h-screen">
      <div className="max-w-[760px] mx-auto px-4 sm:px-6">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6 flex-wrap">
          <button
            onClick={() => router.push("/branch-manager")}
            className="text-sm text-gray-500 hover:text-dark"
          >
            ← Quay lại
          </button>
          <span className="text-gray-300">|</span>
          <div className="flex-1 min-w-0">
            <h1 className="text-xl font-bold text-dark truncate">
              {staff.full_name ?? staff.user_username}
            </h1>
            <p className="text-sm text-gray-400">@{staff.user_username} · {staff.employee_code}</p>
          </div>
          <span
            className={`px-3 py-1 rounded-full text-xs font-medium ${EMPLOYMENT_STATUS_CLASS[staff.employment_status] ?? "text-gray-500 bg-gray-100"}`}
          >
            {EMPLOYMENT_STATUS_MAP[staff.employment_status] ?? staff.employment_status}
          </span>
          {!staff.active && (
            <span className="px-3 py-1 rounded-full text-xs font-medium text-red-600 bg-red-50">
              Vô hiệu hóa
            </span>
          )}
        </div>

        {msg && (
          <div className="mb-4 px-4 py-3 rounded-lg bg-green-50 text-green-700 text-sm">{msg}</div>
        )}
        {error && (
          <div className="mb-4 px-4 py-3 rounded-lg bg-red-50 text-red-600 text-sm">{error}</div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Thông tin liên hệ */}
          <div className="bg-white rounded-xl border border-gray-3 p-5">
            <h2 className="font-semibold text-dark mb-4">Thông tin liên hệ</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>Email</label>
                <input
                  type="email"
                  value={form.email ?? ""}
                  onChange={(e) => set("email", e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Số điện thoại</label>
                <input
                  value={form.phone ?? ""}
                  onChange={(e) => set("phone", e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Họ</label>
                <input
                  value={form.last_name ?? ""}
                  onChange={(e) => set("last_name", e.target.value)}
                  placeholder="(tuỳ chọn)"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Tên</label>
                <input
                  value={form.first_name ?? ""}
                  onChange={(e) => set("first_name", e.target.value)}
                  placeholder="(tuỳ chọn)"
                  className={inputClass}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={labelClass}>Tên đầy đủ</label>
                <input
                  value={form.full_name ?? ""}
                  onChange={(e) => set("full_name", e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Giới tính</label>
                <select
                  value={form.gender ?? "other"}
                  onChange={(e) => set("gender", e.target.value)}
                  className={inputClass}
                >
                  <option value="male">Nam</option>
                  <option value="female">Nữ</option>
                  <option value="other">Khác</option>
                </select>
              </div>
              <div>
                <label className={labelClass}>Ngày sinh</label>
                <input
                  type="date"
                  value={form.birthday ?? ""}
                  onChange={(e) => set("birthday", e.target.value)}
                  className={inputClass}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={labelClass}>Địa chỉ</label>
                <input
                  value={form.address ?? ""}
                  onChange={(e) => set("address", e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>
          </div>

          {/* Thông tin công việc */}
          <div className="bg-white rounded-xl border border-gray-3 p-5">
            <h2 className="font-semibold text-dark mb-4">Thông tin công việc</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>Vai trò</label>
                <select
                  value={form.role ?? ""}
                  onChange={(e) => set("role", e.target.value)}
                  className={inputClass}
                >
                  <option value="saler">Bán hàng</option>
                  <option value="receptionist">Lễ tân</option>
                  <option value="technician">Kỹ thuật viên</option>
                  <option value="branch_manager">Quản lý</option>
                </select>
              </div>
              <div>
                <label className={labelClass}>Trạng thái</label>
                <select
                  value={form.employment_status ?? "working"}
                  onChange={(e) => set("employment_status", e.target.value)}
                  className={inputClass}
                >
                  <option value="working">Đang làm</option>
                  <option value="resigned">Đã nghỉ</option>
                  <option value="suspended">Đình chỉ</option>
                  <option value="maternity_leave">Nghỉ thai sản</option>
                </select>
              </div>
              <div>
                <label className={labelClass}>Phòng ban</label>
                <input
                  value={form.department ?? ""}
                  onChange={(e) => set("department", e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Ngày vào làm</label>
                <input
                  type="date"
                  value={form.hire_date ?? ""}
                  onChange={(e) => set("hire_date", e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Hình thức làm việc</label>
                <select
                  value={form.working_methods ?? ""}
                  onChange={(e) => set("working_methods", e.target.value)}
                  className={inputClass}
                >
                  <option value="">-- Chọn --</option>
                  <option value="full_time">Full-time</option>
                  <option value="part_time">Part-time</option>
                </select>
              </div>
              <div>
                <label className={labelClass}>Ca làm việc</label>
                <input
                  value={form.work_shift ?? ""}
                  onChange={(e) => set("work_shift", e.target.value)}
                  placeholder="VD: Ca sáng"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Giờ bắt đầu</label>
                <input
                  type="time"
                  value={form.working_start_time ?? ""}
                  onChange={(e) => set("working_start_time", e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Giờ kết thúc</label>
                <input
                  type="time"
                  value={form.working_end_time ?? ""}
                  onChange={(e) => set("working_end_time", e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>
          </div>

          {/* Lương */}
          <div className="bg-white rounded-xl border border-gray-3 p-5">
            <h2 className="font-semibold text-dark mb-4">Lương &amp; phụ cấp</h2>
            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label className={labelClass}>Lương cơ bản (đ)</label>
                <input
                  type="number"
                  min="0"
                  value={form.base_salary ?? ""}
                  onChange={(e) => set("base_salary", e.target.value)}
                  placeholder="0"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Phụ cấp (đ)</label>
                <input
                  type="number"
                  min="0"
                  value={form.allowance ?? ""}
                  onChange={(e) => set("allowance", e.target.value)}
                  placeholder="0"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Thưởng (đ)</label>
                <input
                  type="number"
                  min="0"
                  value={form.bonus ?? ""}
                  onChange={(e) => set("bonus", e.target.value)}
                  placeholder="0"
                  className={inputClass}
                />
              </div>
            </div>
          </div>

          <div className="flex gap-3">
            <button
              type="submit"
              disabled={saving}
              className="bg-blue text-white px-6 py-2.5 rounded-lg font-medium hover:bg-blue-dark disabled:opacity-60"
            >
              {saving ? "Đang lưu..." : "Lưu thay đổi"}
            </button>
            <button
              type="button"
              onClick={() => router.push("/branch-manager")}
              className="border border-gray-3 px-6 py-2.5 rounded-lg text-dark hover:bg-gray-1"
            >
              Hủy
            </button>
          </div>
        </form>

        {/* Quản lý tài khoản */}
        <div className="mt-6 bg-white rounded-xl border border-gray-3 p-5">
          <h2 className="font-semibold text-dark mb-4">Quản lý tài khoản</h2>
          <div className="space-y-4">
            {/* Reset password */}
            <div>
              {!showPasswordInput ? (
                <button
                  onClick={() => setShowPasswordInput(true)}
                  className="text-sm bg-yellow-50 text-yellow-700 border border-yellow-200 px-4 py-2 rounded-lg hover:bg-yellow-100 font-medium"
                >
                  🔑 Đặt lại mật khẩu
                </button>
              ) : (
                <div className="flex gap-3 items-end flex-wrap">
                  <div className="flex-1 min-w-[200px]">
                    <label className={labelClass}>Mật khẩu mới (≥ 6 ký tự)</label>
                    <input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className={inputClass}
                      placeholder="Nhập mật khẩu mới..."
                    />
                  </div>
                  <button
                    disabled={actionLoading}
                    onClick={handleResetPassword}
                    className="bg-yellow-500 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-yellow-600 disabled:opacity-60"
                  >
                    Xác nhận
                  </button>
                  <button
                    onClick={() => { setShowPasswordInput(false); setNewPassword(""); }}
                    className="border border-gray-3 px-4 py-2 rounded-lg text-sm hover:bg-gray-1"
                  >
                    Hủy
                  </button>
                </div>
              )}
            </div>

            {/* Activate / Deactivate */}
            <div>
              <button
                disabled={actionLoading}
                onClick={handleToggleActive}
                className={`text-sm px-4 py-2 rounded-lg font-medium disabled:opacity-60 ${
                  staff.active
                    ? "bg-red-50 text-red-600 border border-red-200 hover:bg-red-100"
                    : "bg-green-50 text-green-700 border border-green-200 hover:bg-green-100"
                }`}
              >
                {staff.active ? "🚫 Vô hiệu hóa tài khoản" : "✅ Kích hoạt tài khoản"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default EditStaff;
