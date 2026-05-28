"use client";
import React, { useEffect, useState } from "react";
import {
  getMyStaffProfile,
  updateMyStaffProfile,
  type StaffProfile,
} from "@/services/staff.api";

const GENDER_LABELS: Record<string, string> = {
  male: "Nam",
  female: "Nữ",
  other: "Khác",
};

const STATUS_LABELS: Record<string, string> = {
  working: "Đang làm việc",
  resigned: "Đã nghỉ việc",
  suspended: "Tạm đình chỉ",
  maternity_leave: "Nghỉ thai sản",
};

const METHOD_LABELS: Record<string, string> = {
  part_time: "Bán thời gian",
  full_time: "Toàn thời gian",
};

const StaffProfileCard = () => {
  const [profile, setProfile] = useState<StaffProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Edit modal state
  const [editing, setEditing] = useState(false);
  const [fullName, setFullName] = useState("");
  const [gender, setGender] = useState("other");
  const [birthday, setBirthday] = useState("");
  const [address, setAddress] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState("");

  useEffect(() => {
    getMyStaffProfile()
      .then((data) => {
        setProfile(data);
      })
      .catch(() => {
        setError("Không tải được hồ sơ nhân viên.");
      })
      .finally(() => setLoading(false));
  }, []);

  const openEdit = () => {
    if (!profile) return;
    setFullName(profile.full_name ?? "");
    setGender(profile.gender ?? "other");
    setBirthday(profile.birthday ?? "");
    setAddress(profile.address ?? "");
    setSaveMsg("");
    setEditing(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaveMsg("");
    try {
      const updated = await updateMyStaffProfile({
        full_name: fullName || undefined,
        gender,
        birthday: birthday || undefined,
        address: address || undefined,
      });
      setProfile(updated);
      setEditing(false);
      setSaveMsg("Cập nhật thành công!");
    } catch {
      setSaveMsg("Cập nhật thất bại. Vui lòng thử lại.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="xl:max-w-[370px] w-full bg-white shadow-1 rounded-xl p-7.5 text-center text-dark-4">
        Đang tải hồ sơ...
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="xl:max-w-[370px] w-full bg-white shadow-1 rounded-xl p-7.5 text-center text-red">
        {error || "Không có hồ sơ nhân viên."}
      </div>
    );
  }

  return (
    <>
      <div className="xl:max-w-[370px] w-full bg-white shadow-1 rounded-xl">
        {/* Header */}
        <div className="flex items-center justify-between py-5 px-4 sm:pl-7.5 sm:pr-6 border-b border-gray-3">
          <p className="font-medium text-xl text-dark">Hồ Sơ Nhân Viên</p>
          <button
            className="text-dark ease-out duration-200 hover:text-blue"
            onClick={openEdit}
            title="Chỉnh sửa thông tin cá nhân"
          >
            <svg
              className="fill-current"
              width="20"
              height="20"
              viewBox="0 0 20 20"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                fillRule="evenodd"
                clipRule="evenodd"
                d="M13.9767 1.89656C15.1167 0.75665 16.9648 0.75665 18.1047 1.89656C19.2446 3.03646 19.2446 4.88461 18.1047 6.02452L12.5646 11.5646C12.2552 11.874 12.0614 12.0679 11.8451 12.2366C11.5904 12.4353 11.3147 12.6056 11.0231 12.7446C10.7755 12.8626 10.5154 12.9493 10.1003 13.0876L7.67985 13.8945C7.23298 14.0434 6.74031 13.9271 6.40723 13.594C6.07415 13.261 5.95785 12.7683 6.1068 12.3214L6.91361 9.90098C7.05196 9.48584 7.13862 9.22579 7.25663 8.97817C7.39563 8.68652 7.56598 8.41089 7.76467 8.15614C7.93338 7.93985 8.12722 7.74603 8.43667 7.43662L13.9767 1.89656ZM17.2208 2.78044C16.5691 2.12869 15.5124 2.12869 14.8606 2.78044L14.5468 3.09429C14.5657 3.17417 14.5922 3.26935 14.629 3.37551C14.7484 3.71973 14.9744 4.17305 15.4013 4.59995C15.8282 5.02685 16.2815 5.25285 16.6257 5.37227C16.7319 5.4091 16.8271 5.43556 16.907 5.45448L17.2208 5.14063C17.8726 4.48888 17.8726 3.43219 17.2208 2.78044ZM15.9223 6.4392C15.4923 6.25429 14.9914 5.95784 14.5174 5.48384C14.0434 5.00983 13.747 4.50898 13.5621 4.07901L9.34922 8.29184C9.00213 8.63894 8.866 8.77659 8.75031 8.92492C8.60745 9.10808 8.48497 9.30625 8.38504 9.51594C8.30411 9.68576 8.24187 9.86907 8.08664 10.3347L7.72673 11.4145L8.58678 12.2745L9.66651 11.9146C10.1322 11.7594 10.3155 11.6972 10.4853 11.6162C10.695 11.5163 10.8932 11.3938 11.0763 11.2509C11.2247 11.1353 11.3623 10.9991 11.7094 10.652L15.9223 6.4392Z"
                fill=""
              />
              <path
                d="M3.75065 3.54163C2.77414 3.54163 1.979 4.33677 1.979 5.31328V16.2493C1.979 17.2258 2.77414 18.021 3.75065 18.021H14.6867C15.6632 18.021 16.4583 17.2258 16.4583 16.2493V11.2077C16.4583 10.863 16.7382 10.583 17.0833 10.583C17.4285 10.583 17.7083 10.863 17.7083 11.2077V16.2493C17.7083 17.9163 16.3537 19.271 14.6867 19.271H3.75065C2.08366 19.271 0.729004 17.9163 0.729004 16.2493V5.31328C0.729004 3.64629 2.08366 2.29163 3.75065 2.29163H8.79232C9.1375 2.29163 9.41732 2.57145 9.41732 2.91663C9.41732 3.2618 9.1375 3.54163 8.79232 3.54163H3.75065Z"
                fill=""
              />
            </svg>
          </button>
        </div>

        {/* Body — read-only fields */}
        <div className="p-4 sm:p-7.5">
          <div className="flex flex-col gap-3.5 text-custom-sm">
            <Row label="Mã nhân viên" value={profile.employee_code} />
            <Row label="Họ tên" value={profile.full_name} />
            <Row label="Tài khoản" value={profile.user_username} />
            <Row label="Email" value={profile.user_email} />
            <Row label="Điện thoại" value={profile.user_phone} />
            <Row label="Giới tính" value={GENDER_LABELS[profile.gender] ?? profile.gender} />
            <Row label="Ngày sinh" value={profile.birthday} />
            <Row label="Địa chỉ" value={profile.address} />
            <Row label="Chi nhánh" value={profile.branch ? `Chi nhánh #${profile.branch}` : null} />
            <Row label="Phòng ban" value={profile.department} />
            <Row label="Ngày vào" value={profile.hire_date} />
            <Row label="Hình thức" value={profile.working_methods ? METHOD_LABELS[profile.working_methods] ?? profile.working_methods : null} />
            <Row label="Trạng thái" value={STATUS_LABELS[profile.employment_status] ?? profile.employment_status} />
            <Row label="Lương cơ bản" value={profile.base_salary ? `${Number(profile.base_salary).toLocaleString("vi-VN")}đ` : null} />
            <Row label="Phụ cấp" value={profile.allowance ? `${Number(profile.allowance).toLocaleString("vi-VN")}đ` : null} />
            <Row label="Thưởng" value={profile.bonus ? `${Number(profile.bonus).toLocaleString("vi-VN")}đ` : null} />
          </div>
          {saveMsg && (
            <p className={`mt-3 text-sm ${saveMsg.includes("thành công") ? "text-green-600" : "text-red-600"}`}>
              {saveMsg}
            </p>
          )}
        </div>
      </div>

      {/* Edit Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6 sm:p-8">
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-semibold text-lg text-dark">Chỉnh sửa hồ sơ</h2>
              <button
                onClick={() => setEditing(false)}
                className="text-dark-4 hover:text-dark ease-out duration-200"
              >
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M1 1L17 17M17 1L1 17" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </button>
            </div>

            <form onSubmit={handleSave} className="flex flex-col gap-4">
              <div>
                <label className="block text-sm font-medium text-dark mb-1">Họ tên</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full border border-gray-3 rounded-md px-3 py-2 text-sm outline-none focus:border-blue"
                  placeholder="Nhập họ tên"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-dark mb-1">Giới tính</label>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  className="w-full border border-gray-3 rounded-md px-3 py-2 text-sm outline-none focus:border-blue bg-white"
                >
                  <option value="male">Nam</option>
                  <option value="female">Nữ</option>
                  <option value="other">Khác</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-dark mb-1">Ngày sinh</label>
                <input
                  type="date"
                  value={birthday}
                  onChange={(e) => setBirthday(e.target.value)}
                  className="w-full border border-gray-3 rounded-md px-3 py-2 text-sm outline-none focus:border-blue"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-dark mb-1">Địa chỉ</label>
                <textarea
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  rows={3}
                  className="w-full border border-gray-3 rounded-md px-3 py-2 text-sm outline-none focus:border-blue resize-none"
                  placeholder="Nhập địa chỉ"
                />
              </div>

              {saveMsg && (
                <p className={`text-sm ${saveMsg.includes("thành công") ? "text-green-600" : "text-red"}`}>
                  {saveMsg}
                </p>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 py-2.5 rounded-md bg-blue text-white text-sm font-medium hover:bg-blue-dark ease-out duration-200 disabled:opacity-60"
                >
                  {saving ? "Đang lưu..." : "Lưu thay đổi"}
                </button>
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="flex-1 py-2.5 rounded-md bg-gray-1 text-dark text-sm font-medium hover:bg-gray-3 ease-out duration-200"
                >
                  Hủy
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};

const Row = ({ label, value }: { label: string; value: string | null | undefined }) => (
  <div className="flex gap-2">
    <span className="font-medium text-dark min-w-[100px]">{label}:</span>
    <span className="text-dark-4">{value || <span className="italic text-gray-400">—</span>}</span>
  </div>
);

export default StaffProfileCard;
