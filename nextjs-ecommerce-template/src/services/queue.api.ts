import apiClient from "./api.client";

export type Branch = {
  id: number;
  name: string;
  address: string;
};

export const fetchBranches = async (): Promise<Branch[]> => {
  const res = await apiClient.get("/branches/");
  return Array.isArray(res.data) ? res.data : (res.data?.results ?? []);
};

export type QueueTicket = {
  id: number;
  queue_number: number;
  status: "waiting" | "calling" | "serving" | "completed" | "cancelled";
  branch: number | null;
  branch_name: string | null;
  customer: number | null;
  customer_display_name: string;
  customer_phone: string | null;
  receptionist: number | null;
  receptionist_username: string | null;
  created_at: string;
  call_time: string | null;
};

export const fetchQueueTickets = async (params?: Record<string, string>) => {
  const res = await apiClient.get("/queue-tickets/", { params });
  return Array.isArray(res.data) ? res.data : (res.data?.results ?? []) as QueueTicket[];
};

export const fetchQueueTicketsPaged = async (
  page: number,
  pageSize: number,
  params?: Record<string, string>,
): Promise<{ results: QueueTicket[]; count: number }> => {
  const res = await apiClient.get("/queue-tickets/", {
    params: { page: String(page), page_size: String(pageSize), ...params },
  });
  return { results: res.data.results ?? [], count: res.data.count ?? 0 };
};

export const takeQueueNumber = async (branchId: number): Promise<QueueTicket> => {
  const res = await apiClient.post("/queue-tickets/", { branch: branchId });
  return res.data;
};

export const getQueueTicket = async (id: number): Promise<QueueTicket> => {
  const res = await apiClient.get(`/queue-tickets/${id}/`);
  return res.data;
};

export const callNextQueue = async (): Promise<QueueTicket> => {
  const res = await apiClient.post("/queue-tickets/call-next/");
  return res.data;
};

export const callQueueTicket = async (id: number): Promise<QueueTicket> => {
  const res = await apiClient.post(`/queue-tickets/${id}/call/`);
  return res.data;
};

export const startServingTicket = async (id: number): Promise<QueueTicket> => {
  const res = await apiClient.post(`/queue-tickets/${id}/serve/`);
  return res.data;
};

export const completeQueueTicket = async (id: number): Promise<QueueTicket> => {
  const res = await apiClient.post(`/queue-tickets/${id}/complete/`);
  return res.data;
};

export const cancelQueueTicket = async (id: number): Promise<QueueTicket> => {
  const res = await apiClient.post(`/queue-tickets/${id}/cancel/`);
  return res.data;
};
