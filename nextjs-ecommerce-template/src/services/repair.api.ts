import apiClient from "./api.client";

export type RepairStepUse = {
  id: number;
  product: number;
  product_name: string;
  price: string;
  quantity: number;
  total: string;
};

export type RepairStep = {
  id: number;
  work_log: number;
  step_description: string;
  device_status: string;
  uses: RepairStepUse[];
  created_at: string;
};

export type WorkLog = {
  id: number;
  technician: number;
  technician_name: string;
  repair_ticket: number;
  start_date: string;
  end_date: string | null;
  duration: string | null;
  steps: RepairStep[];
};

export type RepairTicket = {
  id: number;
  branch: number | null;
  branch_name: string | null;
  customer: number | null;
  customer_username: string | null;
  customer_display_name: string;
  customer_name: string | null;
  customer_phone: string | null;
  receptionist: number | null;
  receptionist_name: string | null;
  technician: number | null;
  technician_name: string | null;
  product: number | null;
  product_name: string | null;
  product_description: string | null;
  repair_status: "reception" | "repairing" | "repaired" | "completed" | "cancelled";
  issue_description: string | null;
  estimated_cost: string | null;
  actual_cost: string | null;
  payment_status: "unpaid" | "paid" | "cancelled";
  work_logs: WorkLog[];
  warranty_info: { is_under_warranty: boolean; end_date: string | null } | null;
  active: boolean;
  created_at: string;
  updated_at: string;
};

export type CustomerPurchase = {
  product_id: number;
  product_name: string;
  order_id: number;
  warranty_end_date: string | null;
  warranty_active: boolean;
};

export type CreateRepairPayload = {
  branch?: number;
  customer?: number;
  customer_name?: string;
  customer_phone?: string;
  product?: number;
  product_description?: string;
  issue_description?: string;
  estimated_cost?: string;
};

export const fetchRepairTickets = async (params?: Record<string, string>) => {
  const res = await apiClient.get("/repair-tickets/", { params });
  return Array.isArray(res.data) ? res.data : (res.data?.results ?? []) as RepairTicket[];
};

export type PagedRepairTickets = {
  count: number;
  next: string | null;
  previous: string | null;
  results: RepairTicket[];
};

export const fetchRepairTicketsPaged = async (params?: Record<string, string>): Promise<PagedRepairTickets> => {
  const res = await apiClient.get("/repair-tickets/", { params });
  return res.data;
};

export const fetchRepairTicketById = async (id: number): Promise<RepairTicket> => {
  const res = await apiClient.get(`/repair-tickets/${id}/`);
  return res.data;
};

export type PatchRepairPayload = {
  customer_name?: string;
  customer_phone?: string;
  product_description?: string;
  issue_description?: string;
  estimated_cost?: string;
  actual_cost?: string;
  repair_status?: string;
  payment_status?: string;
};

export const updateRepairPaymentStatus = async (
  id: number,
  status: string,
  amount_paid?: number,
): Promise<{ message: string }> => {
  const res = await apiClient.post(`/repair-tickets/${id}/update-payment-status/`, { status, amount_paid });
  return res.data;
};

export const patchRepairTicket = async (id: number, payload: PatchRepairPayload): Promise<RepairTicket> => {
  const res = await apiClient.patch(`/repair-tickets/${id}/`, payload);
  return res.data;
};

export const cancelRepairTicket = async (id: number): Promise<RepairTicket> => {
  return patchRepairTicket(id, { repair_status: "cancelled", payment_status: "cancelled" });
};

export const createRepairTicket = async (payload: CreateRepairPayload): Promise<RepairTicket> => {
  const res = await apiClient.post("/repair-tickets/", payload);
  return res.data;
};

export const acceptRepairTicket = async (id: number): Promise<RepairTicket> => {
  const res = await apiClient.post(`/repair-tickets/${id}/accept/`);
  return res.data;
};

export const completeRepairTicket = async (id: number): Promise<RepairTicket> => {
  const res = await apiClient.post(`/repair-tickets/${id}/complete/`);
  return res.data;
};

export const markRepairRepaired = async (id: number): Promise<RepairTicket> => {
  const res = await apiClient.post(`/repair-tickets/${id}/repaired/`);
  return res.data;
};

export const updateRepairStatus = async (id: number, new_status: string): Promise<void> => {
  await apiClient.post(`/repair-tickets/${id}/update-repair-status/`, { new_status });
};

export const updatePaymentStatus = async (id: number, status: string): Promise<void> => {
  await apiClient.post(`/repair-tickets/${id}/update-payment-status/`, { status });
};

export const fetchCustomerPurchases = async (customerId: number): Promise<CustomerPurchase[]> => {
  const res = await apiClient.get("/repair-tickets/customer-purchases/", {
    params: { customer_id: customerId },
  });
  return res.data;
};

export const fetchWorkLogs = async (ticketId: number): Promise<WorkLog[]> => {
  const res = await apiClient.get("/work-logs/", { params: { ticket_id: ticketId } });
  return Array.isArray(res.data) ? res.data : (res.data?.results ?? []);
};

export const addRepairStep = async (
  workLogId: number,
  payload: {
    step_description: string;
    device_status?: string;
    used_parts: { product_id: number; quantity: number; price?: number }[];
  }
): Promise<RepairStep> => {
  const res = await apiClient.post(`/work-logs/${workLogId}/add-step/`, payload);
  return res.data;
};

export const completeWorkLog = async (workLogId: number): Promise<WorkLog> => {
  const res = await apiClient.post(`/work-logs/${workLogId}/complete/`);
  return res.data;
};
