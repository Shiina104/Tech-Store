"use client";

import { useCallback, useEffect, useState } from "react";
import {
  adminListUsers,
  adminCreateUser,
  adminUpdateUser,
  adminUpdateStaff,
  adminDeactivateStaff,
  adminActivateStaff,
  adminDeactivateUser,
  adminActivateUser,
  AdminUser,
  adminListBranches,
  AdminBranch,
} from "@/services/admin.api";
import { fetchStaffList, createStaff, StaffProfile } from "@/services/staff.api";

const ROLES = ["customer", "saler", "receptionist", "technician", "branch_manager", "admin"];
const ROLE_LABELS: Record<string, string> = {
  customer: "Khách hàng",
  saler: "Bán hàng",
  receptionist: "Lễ tân",
  technician: "Kỹ thuật viên",
  branch_manager: "Quản lý CN",
  admin: "Tổng quản lý",
};
const STAFF_ROLES = ["saler", "receptionist", "technician", "branch_manager", "admin"];

// ─── Small reusable modal wrapper ─────────────────────────────────────────────

const Modal = ({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
    <div className="bg-white rounded-xl shadow-lg w-full max-w-md mx-4 max-h-[90vh] overflow-y-auto">
      <div className="flex items-center justify-between px-6 py-4 border-b border-gray-3">
        <h3 className="font-semibold text-dark">{title}</h3>
        <button onClick={onClose} className="text-dark-5 hover:text-dark text-xl">✕</button>
      </div>
      <div className="px-6 py-5">{children}</div>
    </div>
  </div>
);

const InputRow = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div>
    <label className="block text-xs text-dark-5 mb-1">{label}</label>
    {children}
  </div>
);

const inputCls = "w-full border border-gray-3 rounded-[5px] px-3 py-2 text-sm text-dark focus:outline-none focus:border-blue";

const SelectRow = ({ label, value, options, onChange }: { label: string; value: string; options: { value: string; label: string }[]; onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void }) => (
  <div>
    <label className="block text-xs text-dark-5 mb-1">{label}</label>
    <select className={inputCls} value={value} onChange={onChange}>
      {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  </div>
);

// ─── Customer sub-tab ─────────────────────────────────────────────────────────

const CustomersSubTab = () => {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [debSearch, setDebSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [editUser, setEditUser] = useState<AdminUser | null>(null);
  const [msg, setMsg] = useState("");
  const PAGE_SIZE = 20;

  useEffect(() => {
    const t = setTimeout(() => setDebSearch(search), 350);
    return () => clearTimeout(t);
  }, [search]);
  useEffect(() => { setPage(1); }, [debSearch]);

  const load = useCallback(() => {
    setLoading(true);
    const params: Record<string, string> = { role: "customer", page: String(page), page_size: String(PAGE_SIZE) };
    if (debSearch) params.search = debSearch;
    adminListUsers(params)
      .then((r) => { setUsers(r.results); setTotal(r.count); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [page, debSearch]);

  useEffect(() => { load(); }, [load]);

  const handleToggleActive = async (u: AdminUser) => {
    if (u.is_active) {
      if (!confirm(`Vô hiệu hoá tài khoản "${u.username}"?`)) return;
      try { await adminDeactivateUser(u.id); setMsg("Đã vô hiệu hoá"); load(); }
      catch { setMsg("Thao tác thất bại"); }
    } else {
      try { await adminActivateUser(u.id); setMsg("Đã kích hoạt"); load(); }
      catch { setMsg("Thao tác thất bại"); }
    }
  };

  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <div className="space-y-4">
      <div className="flex gap-3 items-center flex-wrap">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Tìm username, email, SĐT..."
          className="flex-1 min-w-[200px] border border-gray-3 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:border-blue"
        />
        <button onClick={() => setShowCreate(true)} className="px-4 py-2 bg-blue text-white rounded-lg text-sm hover:bg-blue-dark">+ Thêm khách hàng</button>
      </div>

      {msg && <p className="text-sm text-green">{msg}</p>}

      <div className="bg-white rounded-xl border border-gray-3 overflow-hidden">
        <div className="hidden md:flex px-5 py-3 bg-gray-2 border-b border-gray-3 gap-3 text-2xs font-medium text-dark-5 uppercase">
          <div className="w-[140px]">Username</div>
          <div className="flex-1">Họ tên / Email</div>
          <div className="w-[120px]">SĐT</div>
          <div className="w-[100px]">Ngày đăng ký</div>
          <div className="w-[80px]">Hành động</div>
        </div>
        {loading ? (
          <p className="text-center text-dark-5 py-10">Đang tải...</p>
        ) : users.length === 0 ? (
          <p className="text-center text-dark-5 py-10">Không có dữ liệu</p>
        ) : users.map((u) => (
          <div key={u.id} className={`flex flex-wrap md:flex-nowrap items-center gap-3 px-5 py-3 border-b border-gray-3 last:border-0 hover:bg-gray-1 ${!u.is_active ? "opacity-60" : ""}`}>
            <div className="w-[140px] shrink-0 font-medium text-sm text-dark truncate">
              {u.username}
              {!u.is_active && <span className="ml-1 text-2xs px-1.5 py-0.5 rounded bg-red-light-5 text-red">Đã khoá</span>}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm text-dark truncate">{[u.first_name, u.last_name].filter(Boolean).join(" ") || "—"}</p>
              <p className="text-xs text-dark-5 truncate">{u.email || "—"}</p>
            </div>
            <div className="w-[120px] shrink-0 text-sm text-dark-5">{u.phone || "—"}</div>
            <div className="w-[100px] shrink-0 text-xs text-dark-5">{new Date(u.date_joined).toLocaleDateString("vi-VN")}</div>
            <div className="w-[100px] shrink-0 flex gap-2">
              <button onClick={() => { setEditUser(u); setMsg(""); }} className="text-xs text-blue hover:underline">Sửa</button>
              {u.is_active
                ? <button onClick={() => handleToggleActive(u)} className="text-xs text-red hover:underline">Vô hiệu</button>
                : <button onClick={() => handleToggleActive(u)} className="text-xs text-green hover:underline">Kích hoạt</button>
              }
            </div>
          </div>
        ))}
      </div>

      {totalPages > 1 && (
        <div className="flex justify-center gap-2">
          <button disabled={page === 1} onClick={() => setPage(p => p - 1)} className="px-3 py-1.5 text-xs border border-gray-3 rounded-[5px] disabled:opacity-40">← Trước</button>
          <span className="px-3 py-1.5 text-xs">{page}/{totalPages}</span>
          <button disabled={page === totalPages} onClick={() => setPage(p => p + 1)} className="px-3 py-1.5 text-xs border border-gray-3 rounded-[5px] disabled:opacity-40">Tiếp →</button>
        </div>
      )}

      {showCreate && (
        <CreateCustomerModal
          onClose={() => setShowCreate(false)}
          onCreated={() => { setShowCreate(false); load(); setMsg("Đã tạo khách hàng"); }}
        />
      )}
      {editUser && (
        <EditUserModal
          user={editUser}
          onClose={() => setEditUser(null)}
          onSaved={() => { setEditUser(null); load(); setMsg("Đã cập nhật"); }}
        />
      )}
    </div>
  );
};

// ─── Create customer modal ────────────────────────────────────────────────────

const CreateCustomerModal = ({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) => {
  const [f, setF] = useState({ username: "", password: "", email: "", first_name: "", last_name: "", phone: "" });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF(prev => ({ ...prev, [k]: e.target.value }));

  const handleSubmit = async () => {
    if (!f.username || !f.password) { setErr("Username và mật khẩu là bắt buộc"); return; }
    setSaving(true); setErr("");
    try {
      await adminCreateUser({ ...f, role: "customer" });
      onCreated();
    } catch (e: unknown) {
      const err = e as { response?: { data?: Record<string, string[]> } };
      const d = err?.response?.data;
      setErr(d ? Object.values(d).flat().join(" · ") : "Tạo thất bại");
    } finally { setSaving(false); }
  };

  return (
    <Modal title="Thêm khách hàng" onClose={onClose}>
      <div className="space-y-3">
        <InputRow label="Username *"><input className={inputCls} value={f.username} onChange={set("username")} /></InputRow>
        <InputRow label="Mật khẩu *"><input className={inputCls} type="password" value={f.password} onChange={set("password")} /></InputRow>
        <InputRow label="Email"><input className={inputCls} value={f.email} onChange={set("email")} /></InputRow>
        <div className="grid grid-cols-2 gap-3">
          <InputRow label="Họ"><input className={inputCls} value={f.first_name} onChange={set("first_name")} /></InputRow>
          <InputRow label="Tên"><input className={inputCls} value={f.last_name} onChange={set("last_name")} /></InputRow>
        </div>
        <InputRow label="SĐT"><input className={inputCls} value={f.phone} onChange={set("phone")} /></InputRow>
        {err && <p className="text-xs text-red">{err}</p>}
        <div className="flex gap-3 pt-2">
          <button onClick={onClose} className="flex-1 py-2 border border-gray-3 rounded-[5px] text-sm">Huỷ</button>
          <button onClick={handleSubmit} disabled={saving} className="flex-1 py-2 bg-blue text-white rounded-[5px] text-sm disabled:opacity-60">
            {saving ? "Đang lưu..." : "Tạo"}
          </button>
        </div>
      </div>
    </Modal>
  );
};

const EditUserModal = ({ user, onClose, onSaved }: { user: AdminUser; onClose: () => void; onSaved: () => void }) => {
  const [f, setF] = useState({ email: user.email, first_name: user.first_name, last_name: user.last_name, phone: user.phone ?? "", role: user.role ?? "customer", is_active: !!user.is_active });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF(prev => ({ ...prev, [k]: e.target.value }));

  const handleSave = async () => {
    setSaving(true); setErr("");
    try {
      await adminUpdateUser(user.id, f);
      onSaved();
    } catch { setErr("Cập nhật thất bại"); setSaving(false); }
  };

  return (
    <Modal title={`Sửa: ${user.username}`} onClose={onClose}>
      <div className="space-y-3">
        <InputRow label="Email"><input className={inputCls} value={f.email} onChange={set("email")} /></InputRow>
        <div className="grid grid-cols-2 gap-3">
          <InputRow label="Họ"><input className={inputCls} value={f.first_name} onChange={set("first_name")} /></InputRow>
          <InputRow label="Tên"><input className={inputCls} value={f.last_name} onChange={set("last_name")} /></InputRow>
        </div>
        <InputRow label="SĐT"><input className={inputCls} value={f.phone} onChange={set("phone")} /></InputRow>
        <SelectRow label="Vai trò" value={f.role} options={ROLES.map(r => ({ value: r, label: ROLE_LABELS[r] ?? r }))} onChange={(e) => setF(prev => ({ ...prev, role: e.target.value }))} />
        <SelectRow label="Trạng thái" value={f.is_active ? "active" : "inactive"} options={[{ value: "active", label: "Kích hoạt" }, { value: "inactive", label: "Vô hiệu" }]} onChange={(e) => setF(prev => ({ ...prev, is_active: e.target.value === "active" }))} />
        {err && <p className="text-xs text-red">{err}</p>}
        <div className="flex gap-3 pt-2">
          <button onClick={onClose} className="flex-1 py-2 border border-gray-3 rounded-[5px] text-sm">Huỷ</button>
          <button onClick={handleSave} disabled={saving} className="flex-1 py-2 bg-blue text-white rounded-[5px] text-sm disabled:opacity-60">
            {saving ? "Đang lưu..." : "Lưu"}
          </button>
        </div>
      </div>
    </Modal>
  );
};

// ─── Staff sub-tab ────────────────────────────────────────────────────────────

const StaffSubTab = () => {
  const [staff, setStaff] = useState<StaffProfile[]>([]);
  const [loading, setLoading] = useState(false);
  const [roleFilter, setRoleFilter] = useState("");
  const [search, setSearch] = useState("");
  const [branches, setBranches] = useState<AdminBranch[]>([]);
  const [branchFilter, setBranchFilter] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [showEdit, setShowEdit] = useState<number | null>(null);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    adminListBranches({ page_size: "100" }).then((r) => setBranches(r.results)).catch(() => {});
  }, []);

  const load = useCallback(() => {
    setLoading(true);
    const params: Record<string, string> = {};
    if (roleFilter) params.role = roleFilter;
    if (search) params.search = search;
    if (branchFilter) params.branch = branchFilter;
    fetchStaffList(params)
      .then(setStaff)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [roleFilter, search, branchFilter]);

  useEffect(() => { load(); }, [load]);

  const handleToggleActive = async (s: StaffProfile) => {
    if (s.active) {
      if (!confirm(`Vô hiệu hoá tài khoản "${s.user_username}"?`)) return;
      try { await adminDeactivateStaff(s.id); setMsg("Đã vô hiệu hoá"); load(); }
      catch { setMsg("Thao tác thất bại"); }
    } else {
      try { await adminActivateStaff(s.id); setMsg("Đã kích hoạt"); load(); }
      catch { setMsg("Thao tác thất bại"); }
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-3 flex-wrap items-center">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Tìm tên, username..."
          className="flex-1 min-w-[160px] border border-gray-3 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:border-blue"
        />
        <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="border border-gray-3 rounded-lg px-3 py-2 text-sm bg-white">
          <option value="">Tất cả vai trò</option>
          {STAFF_ROLES.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
        </select>
        <select value={branchFilter} onChange={(e) => setBranchFilter(e.target.value)} className="border border-gray-3 rounded-lg px-3 py-2 text-sm bg-white">
          <option value="">Tất cả CN</option>
          {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
        </select>
        <button onClick={() => setShowCreate(true)} className="px-4 py-2 bg-blue text-white rounded-lg text-sm hover:bg-blue-dark">+ Thêm nhân viên</button>
      </div>

      {msg && <p className="text-sm text-green">{msg}</p>}

      <div className="bg-white rounded-xl border border-gray-3 overflow-hidden">
        <div className="hidden md:flex px-5 py-3 bg-gray-2 border-b border-gray-3 gap-3 text-2xs font-medium text-dark-5 uppercase">
          <div className="w-[130px]">Username</div>
          <div className="flex-1">Họ tên</div>
          <div className="w-[110px]">Vai trò</div>
          <div className="w-[130px]">Chi nhánh</div>
          <div className="w-[100px]">Trạng thái</div>
          <div className="w-[110px]">Hành động</div>
        </div>
        {loading ? (
          <p className="text-center text-dark-5 py-10">Đang tải...</p>
        ) : staff.length === 0 ? (
          <p className="text-center text-dark-5 py-10">Không có nhân viên</p>
        ) : staff.map((s) => (
          <div key={s.id} className={`flex flex-wrap md:flex-nowrap items-center gap-3 px-5 py-3 border-b border-gray-3 last:border-0 hover:bg-gray-1 ${!s.active ? "opacity-60" : ""}`}>
            <div className="w-[130px] shrink-0 text-sm font-medium text-dark truncate">
              {s.user_username}
              {!s.active && <span className="ml-1 text-2xs px-1.5 py-0.5 rounded bg-red-light-5 text-red">Đã khoá</span>}
            </div>
            <div className="flex-1 min-w-0 text-sm text-dark truncate">{s.full_name || "—"}</div>
            <div className="w-[110px] shrink-0">
              <span className="text-xs px-2 py-0.5 rounded-full bg-blue/10 text-blue">{ROLE_LABELS[s.user_role] ?? s.user_role}</span>
            </div>
            <div className="w-[130px] shrink-0 text-sm text-dark-5 truncate">
              {branches.find((b) => b.id === s.branch)?.name ?? (s.branch ? `CN #${s.branch}` : "—")}
            </div>
            <div className="w-[100px] shrink-0">
              <span className={`text-xs px-2 py-0.5 rounded-full ${s.employment_status === "working" ? "bg-green-light-6 text-green" : "bg-gray-2 text-dark-5"}`}>
                {s.employment_status === "working" ? "Đang làm" : s.employment_status}
              </span>
            </div>
            <div className="w-[110px] shrink-0 flex gap-2">
              <button onClick={() => setShowEdit(s.id)} className="text-xs text-blue hover:underline">Sửa</button>
              {s.active
                ? <button onClick={() => handleToggleActive(s)} className="text-xs text-red hover:underline">Vô hiệu</button>
                : <button onClick={() => handleToggleActive(s)} className="text-xs text-green hover:underline">Kích hoạt</button>
              }
            </div>
          </div>
        ))}
      </div>

      {showCreate && (
        <CreateStaffModal
          branches={branches}
          onClose={() => setShowCreate(false)}
          onCreated={() => { setShowCreate(false); load(); setMsg("Đã tạo nhân viên"); }}
        />
      )}
      {showEdit !== null && (
        <EditStaffModal
          staff={staff.find((s) => s.id === showEdit)!}
          branches={branches}
          onClose={() => setShowEdit(null)}
          onSaved={() => { setShowEdit(null); load(); setMsg("Đã cập nhật nhân viên"); }}
        />
      )}
    </div>
  );
};

const CreateStaffModal = ({
  branches,
  onClose,
  onCreated,
}: {
  branches: AdminBranch[];
  onClose: () => void;
  onCreated: () => void;
}) => {
  const [f, setF] = useState({
    username: "", password: "", role: "saler", email: "", first_name: "", last_name: "", phone: "",
    full_name: "", branch: "" as string | number, employment_status: "working",
  });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setF(prev => ({ ...prev, [k]: e.target.value }));

  const handleSave = async () => {
    if (!f.username || !f.password) { setErr("Username và mật khẩu là bắt buộc"); return; }
    setSaving(true); setErr("");
    try {
      const payload: Record<string, unknown> = { ...f };
      if (f.branch === "") delete payload.branch; else payload.branch = Number(f.branch);
      await createStaff(payload as Parameters<typeof createStaff>[0]);
      onCreated();
    } catch (e: unknown) {
      const err = e as { response?: { data?: Record<string, string[]> } };
      const d = err?.response?.data;
      setErr(d ? Object.values(d).flat().join(" · ") : "Tạo thất bại");
    } finally { setSaving(false); }
  };

  return (
    <Modal title="Thêm nhân viên" onClose={onClose}>
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <InputRow label="Username *"><input className={inputCls} value={f.username} onChange={set("username")} /></InputRow>
          <InputRow label="Mật khẩu *"><input className={inputCls} type="password" value={f.password} onChange={set("password")} /></InputRow>
        </div>
        <InputRow label="Vai trò">
          <select className={inputCls} value={f.role} onChange={set("role")}>
            {STAFF_ROLES.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
          </select>
        </InputRow>
        <InputRow label="Chi nhánh">
          <select className={inputCls} value={String(f.branch)} onChange={set("branch")}>
            <option value="">— Chưa gán —</option>
            {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
        </InputRow>
        <InputRow label="Họ tên đầy đủ"><input className={inputCls} value={f.full_name} onChange={set("full_name")} /></InputRow>
        <div className="grid grid-cols-2 gap-3">
          <InputRow label="Họ"><input className={inputCls} value={f.first_name} onChange={set("first_name")} /></InputRow>
          <InputRow label="Tên"><input className={inputCls} value={f.last_name} onChange={set("last_name")} /></InputRow>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <InputRow label="Email"><input className={inputCls} value={f.email} onChange={set("email")} /></InputRow>
          <InputRow label="SĐT"><input className={inputCls} value={f.phone} onChange={set("phone")} /></InputRow>
        </div>
        {err && <p className="text-xs text-red">{err}</p>}
        <div className="flex gap-3 pt-2">
          <button onClick={onClose} className="flex-1 py-2 border border-gray-3 rounded-[5px] text-sm">Huỷ</button>
          <button onClick={handleSave} disabled={saving} className="flex-1 py-2 bg-blue text-white rounded-[5px] text-sm disabled:opacity-60">
            {saving ? "Đang lưu..." : "Tạo"}
          </button>
        </div>
      </div>
    </Modal>
  );
};

const EditStaffModal = ({ staff, branches, onClose, onSaved }: { staff: StaffProfile; branches: AdminBranch[]; onClose: () => void; onSaved: () => void }) => {
  const [active, setActive] = useState(staff.active);
  const [toggling, setToggling] = useState(false);
  const [f, setF] = useState({
    full_name: staff.full_name ?? "",
    gender: staff.gender ?? "",
    birthday: staff.birthday ?? "",
    address: staff.address ?? "",
    department: staff.department ?? "",
    employment_status: staff.employment_status ?? "working",
    hire_date: staff.hire_date ?? "",
    working_methods: staff.working_methods ?? "",
    work_shift: staff.work_shift ?? "",
    working_start_time: staff.working_start_time ?? "",
    working_end_time: staff.working_end_time ?? "",
    base_salary: staff.base_salary ?? "",
    allowance: staff.allowance ?? "",
    bonus: staff.bonus ?? "",
    branch: staff.branch ? String(staff.branch) : "",
    role: staff.user_role ?? "saler",
    email: staff.user_email ?? "",
    phone: staff.user_phone ?? "",
  });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setF(prev => ({ ...prev, [k]: e.target.value }));

  const handleToggleActive = async () => {
    setToggling(true); setErr("");
    try {
      if (active) {
        await adminDeactivateStaff(staff.id);
        setActive(false);
      } else {
        await adminActivateStaff(staff.id);
        setActive(true);
      }
    } catch { setErr("Thao tác thất bại"); }
    finally { setToggling(false); }
  };

  const handleSave = async () => {
    setSaving(true); setErr("");
    try {
      const payload: Record<string, unknown> = {
        full_name: f.full_name || undefined,
        gender: f.gender || undefined,
        birthday: f.birthday || undefined,
        address: f.address || undefined,
        department: f.department || undefined,
        employment_status: f.employment_status || undefined,
        hire_date: f.hire_date || undefined,
        working_methods: f.working_methods || undefined,
        work_shift: f.work_shift || undefined,
        working_start_time: f.working_start_time || undefined,
        working_end_time: f.working_end_time || undefined,
        base_salary: f.base_salary || undefined,
        allowance: f.allowance || undefined,
        bonus: f.bonus || undefined,
        branch: f.branch ? Number(f.branch) : undefined,
        role: f.role || undefined,
        email: f.email || undefined,
        phone: f.phone || undefined,
      };
      await adminUpdateStaff(staff.id, payload);
      onSaved();
    } catch { setErr("Cập nhật thất bại"); setSaving(false); }
  };

  return (
    <Modal title={`Sửa: ${staff.user_username}`} onClose={onClose}>
      <div className="space-y-3">
        <div className="flex items-center justify-between rounded-lg border border-gray-3 px-3 py-2 bg-gray-1">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-dark-5">Tài khoản:</span>
            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${active ? "bg-green-light-6 text-green" : "bg-red-light-6 text-red"}`}>
              {active ? "Đang hoạt động" : "Đã bị khóa"}
            </span>
          </div>
          <button
            onClick={handleToggleActive}
            disabled={toggling}
            className={`text-xs px-3 py-1 rounded-[5px] border font-medium disabled:opacity-60 ${
              active
                ? "border-red text-red hover:bg-red-light-6"
                : "border-green text-green hover:bg-green-light-6"
            }`}
          >
            {toggling ? "..." : active ? "Vô hiệu hóa" : "Kích hoạt"}
          </button>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <InputRow label="Email"><input className={inputCls} value={f.email} onChange={set("email")} /></InputRow>
          <InputRow label="SĐT"><input className={inputCls} value={f.phone} onChange={set("phone")} /></InputRow>
        </div>
        <SelectRow label="Vai trò" value={f.role} options={STAFF_ROLES.map(r => ({ value: r, label: ROLE_LABELS[r] ?? r }))} onChange={(e) => setF(prev => ({ ...prev, role: e.target.value }))} />
        <InputRow label="Chi nhánh">
          <select className={inputCls} value={f.branch} onChange={set("branch")}>
            <option value="">— Chưa gán —</option>
            {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
        </InputRow>
        <InputRow label="Họ tên đầy đủ"><input className={inputCls} value={f.full_name} onChange={set("full_name")} /></InputRow>
        <div className="grid grid-cols-2 gap-3">
          <InputRow label="Giới tính">
            <select className={inputCls} value={f.gender} onChange={set("gender")}>
              <option value="">—</option>
              <option value="male">Nam</option>
              <option value="female">Nữ</option>
              <option value="other">Khác</option>
            </select>
          </InputRow>
          <InputRow label="Ngày sinh"><input className={inputCls} type="date" value={f.birthday} onChange={set("birthday")} /></InputRow>
        </div>
        <InputRow label="Địa chỉ"><input className={inputCls} value={f.address} onChange={set("address")} /></InputRow>
        <div className="grid grid-cols-2 gap-3">
          <InputRow label="Phòng ban"><input className={inputCls} value={f.department} onChange={set("department")} /></InputRow>
          <InputRow label="Ngày vào làm"><input className={inputCls} type="date" value={f.hire_date} onChange={set("hire_date")} /></InputRow>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <SelectRow label="Trạng thái" value={f.employment_status} options={[
            { value: "working", label: "Đang làm" },
            { value: "resigned", label: "Đã nghỉ" },
            { value: "suspended", label: "Tạm đình chỉ" },
            { value: "maternity_leave", label: "Nghỉ thai sản" },
          ]} onChange={(e) => setF(prev => ({ ...prev, employment_status: e.target.value }))} />
          <SelectRow label="Hình thức" value={f.working_methods} options={[
            { value: "", label: "—" },
            { value: "full_time", label: "Toàn thời gian" },
            { value: "part_time", label: "Bán thời gian" },
          ]} onChange={(e) => setF(prev => ({ ...prev, working_methods: e.target.value }))} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <InputRow label="Lương cơ bản"><input className={inputCls} value={f.base_salary} onChange={set("base_salary")} /></InputRow>
          <InputRow label="Phụ cấp"><input className={inputCls} value={f.allowance} onChange={set("allowance")} /></InputRow>
          <InputRow label="Thưởng"><input className={inputCls} value={f.bonus} onChange={set("bonus")} /></InputRow>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <InputRow label="Ca làm"><input className={inputCls} value={f.work_shift} onChange={set("work_shift")} /></InputRow>
          <InputRow label="Giờ bắt đầu"><input className={inputCls} type="time" value={f.working_start_time} onChange={set("working_start_time")} /></InputRow>
          <InputRow label="Giờ kết thúc"><input className={inputCls} type="time" value={f.working_end_time} onChange={set("working_end_time")} /></InputRow>
        </div>
        {err && <p className="text-xs text-red">{err}</p>}
        <div className="flex gap-3 pt-2">
          <button onClick={onClose} className="flex-1 py-2 border border-gray-3 rounded-[5px] text-sm">Huỷ</button>
          <button onClick={handleSave} disabled={saving} className="flex-1 py-2 bg-blue text-white rounded-[5px] text-sm disabled:opacity-60">
            {saving ? "Đang lưu..." : "Lưu"}
          </button>
        </div>
      </div>
    </Modal>
  );
};

// ─── Main UsersTab ────────────────────────────────────────────────────────────

const UsersTab = () => {
  const [sub, setSub] = useState<"customers" | "staff">("customers");
  return (
    <div className="space-y-4">
      <div className="flex gap-1 bg-white border border-gray-3 rounded-xl p-1 w-fit">
        <button
          onClick={() => setSub("customers")}
          className={`px-5 py-2 rounded-lg text-sm font-medium transition-colors ${sub === "customers" ? "bg-blue text-white shadow" : "text-dark hover:bg-gray-1"}`}
        >
          👤 Khách hàng
        </button>
        <button
          onClick={() => setSub("staff")}
          className={`px-5 py-2 rounded-lg text-sm font-medium transition-colors ${sub === "staff" ? "bg-blue text-white shadow" : "text-dark hover:bg-gray-1"}`}
        >
          🧑‍💼 Nhân viên
        </button>
      </div>
      {sub === "customers" ? <CustomersSubTab /> : <StaffSubTab />}
    </div>
  );
};

export default UsersTab;
