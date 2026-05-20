import axios from "axios";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export type ProductQueryParams = {
  page?: number;
  category_id?: number;
  q?: string;
  min_price?: number;
  max_price?: number;
};

export const getProducts = async (params?: ProductQueryParams) => {
  const response = await axios.get(`${API_URL}/products`, {
    params,
  });
  return response.data;
};

export const getProductById = async (id: number) => {
  const response = await axios.get(`${API_URL}/products/${id}`);
  return response.data;
};