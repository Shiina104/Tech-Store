import apiClient from "./api.client";

export type Invoice = {
  id: number;
  invoice_type: "order" | "repair";
  order_id: number | null;
  repair_ticket_id: number | null;
  customer: number | null;
  customer_name: string | null;
  customer_phone: string | null;
  staff: number | null;
  staff_name: string | null;
  total_amount: string;
  amount_paid: string;
  change_amount: string;
  cost_amount: string;
  profit: string;
  note: string | null;
  created_at: string;
};

export const fetchInvoices = async (params?: Record<string, string>): Promise<Invoice[]> => {
  const res = await apiClient.get("/invoices/", { params });
  return Array.isArray(res.data) ? res.data : (res.data?.results ?? []);
};

export const fetchInvoiceByOrder = async (orderId: number): Promise<Invoice | null> => {
  const list = await fetchInvoices({ order_id: String(orderId) });
  return list[0] ?? null;
};

export const fetchInvoiceByRepair = async (repairTicketId: number): Promise<Invoice | null> => {
  const list = await fetchInvoices({ repair_ticket_id: String(repairTicketId) });
  return list[0] ?? null;
};
