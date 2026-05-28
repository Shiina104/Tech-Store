import apiClient from "./api.client";

export type StaffProfile = {
  id: number;
  user_id: number;
  user_username: string;
  user_email: string;
  user_phone: string | null;
  user_role: string;
  employee_code: string;
  full_name: string | null;
  gender: string;
  birthday: string | null;
  address: string | null;
  department: string | null;
  branch: number | null;
  branch_joined_date: string | null;
  hire_date: string | null;
  working_methods: string | null;
  employment_status: string;
  base_salary: string;
  allowance: string;
  bonus: string;
  work_shift: string | null;
  working_start_time: string | null;
  working_end_time: string | null;
  branch_name: string | null;
  active: boolean;
  created_at: string;
  updated_at: string;
};

export type CreateStaffPayload = {
  username: string;
  password: string;
  role: string;
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string;
  full_name?: string;
  gender?: string;
  birthday?: string;
  address?: string;
  department?: string;
  employment_status?: string;
  hire_date?: string;
  working_methods?: string;
  work_shift?: string;
  working_start_time?: string;
  working_end_time?: string;
  base_salary?: string;
  allowance?: string;
  bonus?: string;
  branch?: number;
};

export type UpdateStaffPayload = {
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string;
  role?: string;
  full_name?: string;
  department?: string;
  gender?: string;
  employment_status?: string;
  branch?: number;
  birthday?: string;
  address?: string;
  hire_date?: string;
  working_methods?: string;
  base_salary?: string;
  allowance?: string;
  bonus?: string;
  work_shift?: string;
  working_start_time?: string;
  working_end_time?: string;
};

export type BranchStats = {
  staff_total: number;
  staff_by_status: Record<string, number>;
  repair_by_status: Record<string, number>;
  revenue_this_month: number;
  stock_total_products: number;
  low_stock_count: number;
};

export const fetchStaffList = async (params?: Record<string, string>): Promise<StaffProfile[]> => {
  const res = await apiClient.get("/staff-profiles/", { params });
  return Array.isArray(res.data) ? res.data : (res.data?.results ?? []);
};

export const fetchStaffById = async (id: number): Promise<StaffProfile> => {
  const res = await apiClient.get(`/staff-profiles/${id}/`);
  return res.data;
};

export const createStaff = async (payload: CreateStaffPayload): Promise<StaffProfile> => {
  const res = await apiClient.post("/staff-profiles/", payload);
  return res.data;
};

export const updateStaff = async (id: number, payload: UpdateStaffPayload): Promise<StaffProfile> => {
  const res = await apiClient.patch(`/staff-profiles/${id}/`, payload);
  return res.data;
};

export const resetStaffPassword = async (id: number, new_password: string): Promise<void> => {
  await apiClient.post(`/staff-profiles/${id}/reset-password/`, { new_password });
};

export const deactivateStaff = async (id: number): Promise<void> => {
  await apiClient.post(`/staff-profiles/${id}/deactivate/`);
};

export const getMyStaffProfile = async (): Promise<StaffProfile> => {
  const res = await apiClient.get("/staff-profiles/me/");
  return res.data;
};

export type UpdateMyStaffProfilePayload = {
  full_name?: string;
  gender?: string;
  birthday?: string;
  address?: string;
};

export const updateMyStaffProfile = async (payload: UpdateMyStaffProfilePayload): Promise<StaffProfile> => {
  const res = await apiClient.patch("/staff-profiles/update-me/", payload);
  return res.data;
};

export const activateStaff = async (id: number): Promise<void> => {
  await apiClient.post(`/staff-profiles/${id}/activate/`);
};

export const fetchBranchStats = async (): Promise<BranchStats> => {
  const res = await apiClient.get("/branch-stats/");
  return res.data;
};

export type MonthlyRevenue = {
  month: number;
  sales_revenue: number;
  repair_revenue: number;
};

export type WeeklyRevenue = {
  week: number;
  sales_revenue: number;
  repair_revenue: number;
};

export type TopProduct = {
  product_id: number;
  product_name: string;
  quantity_sold: number;
  revenue: number;
};

export type BranchAnalytics = {
  year: number;
  month?: number | null;
  revenue_by_month: MonthlyRevenue[];
  revenue_by_week: WeeklyRevenue[] | null;
  top_products: TopProduct[];
};

export const fetchBranchAnalytics = async (params: {
  year: number;
  month?: number;
}): Promise<BranchAnalytics> => {
  const res = await apiClient.get("/branch-analytics/", { params });
  return res.data;
};
