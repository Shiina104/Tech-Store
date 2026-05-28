import apiClient from "./api.client";

// ── Types ─────────────────────────────────────────────────────────────────────

export type AdminStats = {
  total_users: number;
  total_customers: number;
  total_staff: number;
  total_branches: number;
  orders_this_month: number;
  revenue_this_month: number;
  repair_revenue_this_month: number;
  pending_orders: number;
  active_repairs: number;
  low_stock: number;
  branch_revenue: { branch: string; revenue: number }[];
};

export type AdminUser = {
  id: number;
  username: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  role: string;
  date_joined: string;
  is_active: boolean;
};

export type AdminStaff = {
  id: number;
  branch: number;
  full_name: string;
  gender: string;
  birthday: string;
  address: string;
  department: string;
  employment_status: string;
  base_salary: string;
  allowance: string;
  bonus: string;
  work_shift: string;
  working_start_time: string;
  working_end_time: string;
  active: boolean;
};

export type AdminBranch = {
  id: number;
  name: string;
  address: string;
  phone: string;
  email: string | null;
  opening_hours: string | null;
  active: boolean;
};

export type AdminCategory = {
  id: number;
  name: string;
  products_count?: number;
  active: boolean;
};

export type AdminProductDetail = {
  id?: number;
  name: string;
  description?: string;
  delete?: boolean;
};

export type AdminProductImage = {
  id?: number;
  image: string;
  delete?: boolean;
};

export type AdminProduct = {
  id: number;
  name: string;
  price: string;
  selling_price: string;
  category: number | null;
  category_name: string | null;
  warranty_period: number | null;
  description: string | null;
  active: boolean;
  images: AdminProductImage[];
  details: AdminProductDetail[];
  stock_info: { id: number; branch_name: string; quantity: number }[];
};

export type PagedResult<T> = {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
};

// ── Admin stats ───────────────────────────────────────────────────────────────

export const getAdminStats = async (): Promise<AdminStats> => {
  const res = await apiClient.get("/admin-stats/");
  return res.data;
};

export const getBranchAnalytics = async (
  params: Record<string, string>
): Promise<unknown> => {
  const res = await apiClient.get("/branch-analytics/", { params });
  return res.data;
};

// ── Users ─────────────────────────────────────────────────────────────────────

export const adminListUsers = async (
  params?: Record<string, string>
): Promise<PagedResult<AdminUser>> => {
  const res = await apiClient.get("/users/", { params });
  if (Array.isArray(res.data)) return { count: res.data.length, next: null, previous: null, results: res.data };
  return res.data;
};

export const adminCreateUser = async (payload: Record<string, unknown>): Promise<AdminUser> => {
  const res = await apiClient.post("/users/", payload);
  return res.data;
};

export const adminUpdateUser = async (
  id: number,
  payload: Record<string, unknown>
): Promise<AdminUser> => {
  const res = await apiClient.patch(`/users/${id}/`, payload);
  return res.data;
};

export const adminDeleteUser = async (id: number): Promise<void> => {
  await apiClient.delete(`/users/${id}/`);
};

export const adminDeactivateUser = async (id: number): Promise<void> => {
  await apiClient.post(`/users/${id}/deactivate/`);
};

export const adminActivateUser = async (id: number): Promise<void> => {
  await apiClient.post(`/users/${id}/activate/`);
};

export const adminUpdateStaff = async (
  id: number,
  payload: Record<string, unknown>
): Promise<AdminStaff> => {
  const res = await apiClient.patch(`/staff-profiles/${id}/`, payload);
  return res.data;
};

export const adminDeactivateStaff = async (id: number): Promise<void> => {
  await apiClient.post(`/staff-profiles/${id}/deactivate/`);
};

export const adminActivateStaff = async (id: number): Promise<void> => {
  await apiClient.post(`/staff-profiles/${id}/activate/`);
};

// ── Branches ──────────────────────────────────────────────────────────────────

export const adminListBranches = async (
  params?: Record<string, string>
): Promise<PagedResult<AdminBranch>> => {
  const res = await apiClient.get("/branches/", { params });
  if (Array.isArray(res.data)) return { count: res.data.length, next: null, previous: null, results: res.data };
  return res.data;
};

export const adminCreateBranch = async (
  payload: Partial<AdminBranch>
): Promise<AdminBranch> => {
  const res = await apiClient.post("/branches/", payload);
  return res.data;
};

export const adminUpdateBranch = async (
  id: number,
  payload: Partial<AdminBranch>
): Promise<AdminBranch> => {
  const res = await apiClient.patch(`/branches/${id}/`, payload);
  return res.data;
};

export const adminDeleteBranch = async (id: number): Promise<void> => {
  await apiClient.delete(`/branches/${id}/`);
};

export const adminActivateBranch = async (id: number): Promise<void> => {
  await apiClient.post(`/branches/${id}/activate/`);
};

// ── Categories ────────────────────────────────────────────────────────────────

export const adminListCategories = async (
  params?: Record<string, string>
): Promise<PagedResult<AdminCategory>> => {
  const res = await apiClient.get("/categories/", { params });
  if (Array.isArray(res.data)) return { count: res.data.length, next: null, previous: null, results: res.data };
  return res.data;
};

export const adminCreateCategory = async (name: string): Promise<AdminCategory> => {
  const res = await apiClient.post("/categories/", { name });
  return res.data;
};

export const adminUpdateCategory = async (
  id: number,
  name: string
): Promise<AdminCategory> => {
  const res = await apiClient.patch(`/categories/${id}/`, { name });
  return res.data;
};

export const adminDeleteCategory = async (id: number): Promise<void> => {
  await apiClient.delete(`/categories/${id}/`);
};

export const adminActivateCategory = async (id: number): Promise<void> => {
  await apiClient.post(`/categories/${id}/activate/`);
};

// ── Products ──────────────────────────────────────────────────────────────────

export const adminListProducts = async (
  params?: Record<string, string>
): Promise<PagedResult<AdminProduct>> => {
  const res = await apiClient.get("/products/", { params });
  if (Array.isArray(res.data)) return { count: res.data.length, next: null, previous: null, results: res.data };
  return res.data;
};

export const adminGetProduct = async (id: number): Promise<AdminProduct> => {
  const res = await apiClient.get(`/products/${id}/`);
  return res.data;
};

export const adminCreateProduct = async (form: FormData): Promise<AdminProduct> => {
  const res = await apiClient.post("/products/", form, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return res.data;
};

export const adminUpdateProduct = async (id: number, form: FormData): Promise<AdminProduct> => {
  const res = await apiClient.patch(`/products/${id}/`, form, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return res.data;
};

export const adminDeleteProduct = async (id: number): Promise<void> => {
  await apiClient.delete(`/products/${id}/`);
};

export const adminActivateProduct = async (id: number): Promise<void> => {
  await apiClient.post(`/products/${id}/activate/`);
};

// ── Orders ────────────────────────────────────────────────────────────────────

export const adminListOrders = async (
  params?: Record<string, string>
): Promise<PagedResult<unknown>> => {
  const res = await apiClient.get("/orders/", { params });
  if (Array.isArray(res.data)) return { count: res.data.length, next: null, previous: null, results: res.data };
  return res.data;
};

export const adminUpdateOrder = async (
  id: number,
  payload: Record<string, unknown>
): Promise<unknown> => {
  const res = await apiClient.patch(`/orders/${id}/`, payload);
  return res.data;
};

// ── Queues ────────────────────────────────────────────────────────────────────

export const adminListQueues = async (
  params?: Record<string, string>
): Promise<PagedResult<unknown>> => {
  const res = await apiClient.get("/queue-tickets/", { params });
  if (Array.isArray(res.data)) return { count: res.data.length, next: null, previous: null, results: res.data };
  return res.data;
};

// ── Repair Tickets ────────────────────────────────────────────────────────────

export const adminListRepairs = async (
  params?: Record<string, string>
): Promise<PagedResult<unknown>> => {
  const res = await apiClient.get("/repair-tickets/", { params });
  if (Array.isArray(res.data)) return { count: res.data.length, next: null, previous: null, results: res.data };
  return res.data;
};
