import apiClient from "./api.client";

export type OrderItem = {
  id: number;
  product: number;
  product_name: string;
  quantity: number;
  price: string;
  subtotal: string;
};

export type UpdateOrderPayload = {
  status?: string;
  payment_status?: string;
  payment_method?: string;
  shipping_status?: string;
  tracking_number?: string;
  note?: string;
  customer_name?: string;
  customer_phone?: string;
};

export type Order = {
  id: number;
  customer: number | null;
  customer_display_name: string;
  customer_name: string | null;
  customer_phone: string | null;
  customer_username: string | null;
  saler: number | null;
  saler_name: string | null;
  status: string;
  payment_status: string;
  payment_method: string;
  delivery_method: "delivery" | "pickup";
  pickup_branch: number | null;
  pickup_branch_name: string | null;
  shipping_address: string | null;
  shipping_status: string;
  tracking_number: string | null;
  note: string | null;
  total_amount: string;
  items: OrderItem[];
  total_items: number;
  created_at: string;
  updated_at: string;
};

export type CreateOrderPayload = {
  from_cart?: boolean;
  customer?: number;
  customer_name?: string;
  customer_phone?: string;
  items?: { product: number; quantity: number; price?: number }[];
  delivery_method: "delivery" | "pickup";
  shipping_address?: string;
  pickup_branch?: number;
  payment_method: "cod" | "bank_transfer" | "cash";
  note?: string;
  status?: string;
};

export type Branch = {
  id: number;
  name: string;
  address: string;
  phone?: string;
};

export const getMyOrders = async (params?: Record<string, string>): Promise<Order[]> => {
  const response = await apiClient.get("/orders/", { params });
  const data = response.data;
  return Array.isArray(data) ? data : (data.results ?? []);
};

export type PagedOrders = { count: number; next: string | null; previous: string | null; results: Order[] };

export const getMyOrdersPaged = async (page: number, pageSize = 10, mode: "mine" = "mine"): Promise<PagedOrders> => {
  const response = await apiClient.get("/orders/", { params: { page, page_size: pageSize, mode } });
  return response.data;
};

export const getOrderDetail = async (id: number): Promise<Order> => {
  const response = await apiClient.get(`/orders/${id}/`);
  return response.data;
};

export const createOrder = async (payload: CreateOrderPayload): Promise<Order> => {
  const response = await apiClient.post("/orders/", payload);
  return response.data;
};

export const cancelOrder = async (id: number): Promise<Order> => {
  const response = await apiClient.post(`/orders/${id}/cancel/`, {});
  return response.data;
};

export const getBranches = async (): Promise<Branch[]> => {
  const response = await apiClient.get("/branches/");
  const data = response.data;
  return Array.isArray(data) ? data : (data.results ?? []);
};

export const acceptOrder = async (id: number): Promise<{ message: string; saler_id: number }> => {
  const response = await apiClient.post(`/orders/${id}/accept/`, {});
  return response.data;
};

export const updateOrder = async (id: number, payload: UpdateOrderPayload): Promise<Order> => {
  const response = await apiClient.patch(`/orders/${id}/update/`, payload);
  return response.data;
};

export const confirmOrderPayment = async (
  id: number,
  amount_paid?: number,
): Promise<{ message: string }> => {
  const response = await apiClient.post(`/orders/${id}/confirm-payment/`, { amount_paid });
  return response.data;
};

export const getSalerOrders = async (mode: "available" | "takeon", params?: Record<string, string>): Promise<Order[]> => {
  const response = await apiClient.get("/orders/", { params: { mode, ...params } });
  const data = response.data;
  return Array.isArray(data) ? data : (data.results ?? []);
};

export type PagedOrders = {
  count: number;
  next: string | null;
  previous: string | null;
  results: Order[];
};

export const getSalerOrdersPaged = async (params?: Record<string, string>): Promise<PagedOrders> => {
  const response = await apiClient.get("/orders/", { params: { mode: "takeon", ...params } });
  return response.data;
};
