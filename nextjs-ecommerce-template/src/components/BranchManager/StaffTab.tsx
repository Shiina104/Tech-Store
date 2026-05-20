"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  StaffProfile,
  fetchStaffList,
  resetStaffPassword,
  deactivateStaff,
  activateStaff,
} from "@/services/staff.api";
import {
  fmtDate,
  EMPLOYMENT_STATUS_MAP,
  EMPLOYMENT_STATUS_CLASS,
  ROLE_MAP,
} from "./helpers";

const StaffTab = () => {
  const router = useRouter();
  const [staff, setStaff] = useState<StaffProfile[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [activeFilter, setActiveFilter] = useState("true");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    const params: Record<string, string> = { active: activeFilter };
    if (search.trim()) params.q = search.trim();
    if (statusFilter) params.employment_status = statusFilter;
    try {
      const data = await fetchStaffList(params);
      setStaff(data);
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, activeFilter]);

  useEffect(() => {
    const t = setTimeout(load, 350);
    return () => clearTimeout(t);
  }, [load]);

  const handleResetPassword = async (s: StaffProfile) => {
    if (!confirm(`Đặt lại mật khẩu của ${s.full_name ?? s.user_username} về "123456"?`)) return;
    setActionLoading(true);
    try {
      await resetStaffPassword(s.id, "123456");
      setMsg("Đã đặt lại mật khẩu về 123456.");
      setTimeout(() => setMsg(""), 3000);
    } finally {
      setActionLoading(false);
    }
  };

  const handleToggleActive = async (s: StaffProfile) => {
    const action = s.active ? "vô hiệu hóa" : "kích hoạt lại";
    if (!confirm(`Bạn có chắc muốn ${action} tài khoản ${s.full_name ?? s.user_username}?`)) return;
    setActionLoading(true);
    try {
      if (s.active) await deactivateStaff(s.id);
      else await activateStaff(s.id);
      await load();
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div>
      {msg && (
        <div className="mb-3 px-4 py-2 rounded-lg bg-green-50 text-green-700 text-sm">{msg}</div>
      )}

      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Tìm tên, mã nhân viên, username..."
          className="border border-gray-3 rounded-lg px-3 py-2 text-sm flex-1 focus:outline-none focus:border-blue"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="border border-gray-3 rounded-lg px-3 py-2 text-sm"
        >
          <option value="">Tất cả trạng thái</option>
          <option value="working">Đang làm</option>
          <option value="resigned">Đã nghỉ</option>
          <option value="suspended">Đình chỉ</option>
        </select>
        <select
          value={activeFilter}
          onChange={(e) => setActiveFilter(e.target.value)}
          className="border border-gray-3 rounded-lg px-3 py-2 text-sm"
        >
          <option value="true">Đang hoạt động</option>
          <option value="false">Đã vô hiệu hóa</option>
          <option value="all">Tất cả</option>
        </select>
        <button
          onClick={() => router.push("/branch-manager/staff/create")}
          className="bg-blue text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-dark whitespace-nowrap"
        >
          + Thêm nhân viên
        </button>
      </div>

      {loading && <p className="text-gray-400 text-sm">Đang tải...</p>}
      {!loading && staff.length === 0 && (
        <p className="text-gray-400 text-sm text-center py-8">Không có nhân viên nào</p>
      )}

      <div className="space-y-3">
        {staff.map((s) => (
          <div
            key={s.id}
            className={`border rounded-xl bg-white p-4 cursor-pointer transition-shadow hover:shadow-sm ${
              s.active ? "border-gray-3" : "border-red-200 opacity-70"
            }`}
            onClick={() => setSelectedId(selectedId === s.id ? null : s.id)}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1 flex-wrap">
                  <span className="font-bold text-dark">{s.full_name ?? s.user_username}</span>
                  <span className="text-xs text-gray-400">{s.employee_code}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                      EMPLOYMENT_STATUS_CLASS[s.employment_status] ?? "text-gray-500 bg-gray-100"
                    }`}
                  >
                    {EMPLOYMENT_STATUS_MAP[s.employment_status] ?? s.employment_status}
                  </span>
                  {!s.active && (
                    <span className="px-2 py-0.5 rounded-full text-xs font-medium text-red-600 bg-red-50">
                      Vô hiệu hóa
                    </span>
                  )}
                </div>
                <p className="text-sm text-gray-500">{ROLE_MAP[s.user_role] ?? s.user_role}</p>
                <p className="text-xs text-gray-400 mt-0.5">
                  @{s.user_username} {s.user_phone ? `· ${s.user_phone}` : ""}
                </p>
              </div>
              <span className="text-xs text-gray-400">{fmtDate(s.created_at)}</span>
            </div>

            {selectedId === s.id && (
              <div
                className="mt-4 pt-4 border-t border-gray-3"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-sm mb-4">
                  {s.user_email && (
                    <p>
                      <span className="text-gray-400">Email:</span> {s.user_email}
                    </p>
                  )}
                  {s.department && (
                    <p>
                      <span className="text-gray-400">Phòng ban:</span> {s.department}
                    </p>
                  )}
                  {s.hire_date && (
                    <p>
                      <span className="text-gray-400">Ngày vào làm:</span> {fmtDate(s.hire_date)}
                    </p>
                  )}
                  {s.working_methods && (
                    <p>
                      <span className="text-gray-400">Hình thức:</span>{" "}
                      {s.working_methods === "full_time" ? "Full-time" : "Part-time"}
                    </p>
                  )}
                </div>
                <div className="flex gap-2 flex-wrap">
                  <button
                    onClick={() => router.push(`/branch-manager/staff/${s.id}`)}
                    className="text-xs bg-blue-50 text-blue-700 border border-blue-200 px-3 py-1.5 rounded-md hover:bg-blue-100 font-medium"
                  >
                    ✏️ Chỉnh sửa
                  </button>
                  <button
                    disabled={actionLoading}
                    onClick={() => handleResetPassword(s)}
                    className="text-xs bg-yellow-50 text-yellow-700 border border-yellow-200 px-3 py-1.5 rounded-md hover:bg-yellow-100 font-medium disabled:opacity-60"
                  >
                    🔑 Đặt lại mật khẩu
                  </button>
                  <button
                    disabled={actionLoading}
                    onClick={() => handleToggleActive(s)}
                    className={`text-xs px-3 py-1.5 rounded-md font-medium disabled:opacity-60 ${
                      s.active
                        ? "bg-red-50 text-red-600 border border-red-200 hover:bg-red-100"
                        : "bg-green-50 text-green-700 border border-green-200 hover:bg-green-100"
                    }`}
                  >
                    {s.active ? "🚫 Vô hiệu hóa" : "✅ Kích hoạt"}
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default StaffTab;
