import apiClient from "./api.client";

export type Warranty = {
  id: number;
  order: number | null;
  repair_ticket: number | null;
  product: number;
  product_name: string;
  start_date: string;
  end_date: string;
  days_remaining: string;
  active: boolean;
};

export const fetchWarranties = async (mode = "mine"): Promise<Warranty[]> => {
  const res = await apiClient.get("/warranties/", { params: { mode } });
  return Array.isArray(res.data) ? res.data : (res.data?.results ?? []);
};

export type PagedWarranties = { count: number; next: string | null; previous: string | null; results: Warranty[] };

export const fetchWarrantiesPaged = async (page: number, pageSize = 10, mode = "mine"): Promise<PagedWarranties> => {
  const res = await apiClient.get("/warranties/", { params: { page, page_size: pageSize, mode } });
  return res.data;
};
