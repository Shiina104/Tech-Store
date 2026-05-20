import apiClient from "./api.client";

export type ProductStock = {
  id: number;
  product: number;
  product_name: string;
  branch: number;
  branch_name: string;
  quantity: number;
  active: boolean;
};

export type StockLog = {
  id: number;
  product: number;
  product_name?: string;
  branch: number;
  branch_name?: string;
  change_type: string;
  quantity_before: number;
  quantity_change: number;
  quantity_after: number;
  note: string | null;
  created_by: number | null;
  created_at: string;
};

export type SimpleProduct = {
  id: number;
  name: string;
  selling_price: string;
  stock_info?: { branch: number; quantity: number }[];
};

export const fetchBranchStocks = async (params?: Record<string, string>): Promise<ProductStock[]> => {
  const res = await apiClient.get("/stocks/", { params });
  return Array.isArray(res.data) ? res.data : (res.data?.results ?? []);
};

export type PagedResult<T> = {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
};

export const fetchBranchStocksPaged = async (
  params?: Record<string, string>,
): Promise<PagedResult<ProductStock>> => {
  const res = await apiClient.get("/stocks/", { params });
  if (Array.isArray(res.data)) {
    return { count: res.data.length, next: null, previous: null, results: res.data };
  }
  return {
    count: res.data.count ?? 0,
    next: res.data.next ?? null,
    previous: res.data.previous ?? null,
    results: res.data.results ?? [],
  };
};

export const updateStock = async (
  productId: number,
  quantity: number,
  note: string,
  branchId?: number,
): Promise<ProductStock> => {
  const body: Record<string, unknown> = { quantity, note };
  if (branchId) body.branch_id = branchId;
  const res = await apiClient.post(`/products/${productId}/update-stock/`, body);
  return res.data;
};

export const importStock = async (
  productId: number,
  quantity: number,
  note: string,
  branchId?: number,
): Promise<ProductStock> => {
  const body: Record<string, unknown> = { quantity, note };
  if (branchId) body.branch_id = branchId;
  const res = await apiClient.post(`/products/${productId}/import-stock/`, body);
  return res.data;
};

export const fetchStockLogs = async (params?: Record<string, string>): Promise<StockLog[]> => {
  const res = await apiClient.get("/stock-logs/", { params });
  return Array.isArray(res.data) ? res.data : (res.data?.results ?? []);
};

export const fetchAllProducts = async (q?: string): Promise<SimpleProduct[]> => {
  const res = await apiClient.get("/products/", { params: q ? { q } : {} });
  return Array.isArray(res.data) ? res.data : (res.data?.results ?? []);
};
