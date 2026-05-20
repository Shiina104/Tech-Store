"use client";
import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CreateStaffPayload, createStaff } from "@/services/staff.api";
import { getStoredUser } from "@/services/auth.api";

const INITIAL: CreateStaffPayload = {
  username: "",
  password: "123456",
  role: "saler",
  first_name: "",
  last_name: "",
  full_name: "",
  email: "",
  phone: "",
  gender: "other",
  birthday: "",
  address: "",
  department: "",
  employment_status: "working",
  hire_date: "",
  working_methods: "",
  work_shift: "",
  working_start_time: "",
  working_end_time: "",
  base_salary: "",
  allowance: "",
  bonus: "",
};

const CreateStaff = () => {
  const router = useRouter();
  const [form, setForm] = useState<CreateStaffPayload>(INITIAL);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const set = (k: keyof CreateStaffPayload, v: string) =>
    setForm((f) => ({ ...f, [k]: v }));

  useEffect(() => {
    const u = getStoredUser();
    if (!u || !["branch_manager", "admin"].includes(u.role)) {
      router.replace("/");
    }
  }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      // Strip empty strings — backend rejects "" for date/decimal fields
      const payload = Object.fromEntries(
        Object.entries(form).filter(([, v]) => v !== "" && v !== undefined),
      ) as CreateStaffPayload;
      await createStaff(payload);
      router.push("/branch-manager");
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: Record<string, string[]> } };
      const msg = axiosErr?.response?.data
        ? Object.values(axiosErr.response.data).flat().join(", ")
        : "Không thể tạo tài khoản.";
      setError(msg);
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    "w-full border border-gray-3 rounded-md px-3 py-2 text-sm focus:outline-none focus:border-blue";
  const labelClass = "block text-sm font-medium text-dark mb-1";

  return (
    <section className="py-10 bg-gray-2 min-h-screen">
      <div className="max-w-[760px] mx-auto px-4 sm:px-6">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6 flex-wrap">
          <button
            type="button"
            onClick={() => router.push("/branch-manager")}
            className="text-sm text-gray-500 hover:text-dark"
          >
            ← Quay lại
          </button>
          <span className="text-gray-300">|</span>
          <h1 className="text-xl font-bold text-dark">Tạo tài khoản nhân viên</h1>
        </div>

        {error && (
          <div className="mb-4 px-4 py-3 rounded-lg bg-red-50 text-red-600 text-sm">{error}</div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Tài khoản */}
          <div className="bg-white rounded-xl border border-gray-3 p-5">
            <h2 className="font-semibold text-dark mb-4">Thông tin tài khoản</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>
                  Tên đăng nhập <span className="text-red">*</span>
                </label>
                <input
                  required
                  value={form.username}
                  onChange={(e) => set("username", e.target.value)}
                  className={inputClass}
                  autoComplete="off"
                />
              </div>
              <div>
                <label className={labelClass}>
                  Mật khẩu <span className="text-red">*</span>
                </label>
                <input
                  required
                  value={form.password}
                  onChange={(e) => set("password", e.target.value)}
                  className={inputClass}
                  autoComplete="new-password"
                />
              </div>
            </div>
          </div>

          {/* Thông tin liên hệ */}
          <div className="bg-white rounded-xl border border-gray-3 p-5">
            <h2 className="font-semibold text-dark mb-4">Thông tin liên hệ</h2>
            <div className="grid sm:grid-cols-2 gap-4">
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
                <label className={labelClass}>
                  Vai trò <span className="text-red">*</span>
                </label>
                <select
                  required
                  value={form.role}
                  onChange={(e) => set("role", e.target.value)}
                  className={inputClass}
                >
                  <option value="saler">Bán hàng</option>
                  <option value="receptionist">Lễ tân</option>
                  <option value="technician">Kỹ thuật viên</option>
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
              {saving ? "Đang tạo..." : "Tạo tài khoản"}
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
      </div>
    </section>
  );
};

export default CreateStaff;
