import apiClient from "./api.client";

export type CartApiItem = {
  id: number;
  product: number;
  product_name: string;
  product_selling_price: string;
  product_image: string | null;
  stock_quantity: number;
  quantity: number;
  subtotal: string;
  active: boolean;
};

export type CartApiResponse = {
  id: number;
  customer: number;
  items: CartApiItem[];
  total_amount: string;
  total_items: number;
  created_at: string;
  updated_at: string;
};

export const getMyCart = async () => {
  const response = await apiClient.get<CartApiResponse>("/cart/my-cart/");
  return response.data;
};

export const addCartItem = async (productId: number, quantity = 1) => {
  const response = await apiClient.post<CartApiResponse>("/cart/add-item/", {
    product_id: productId,
    quantity,
  });
  return response.data;
};

export const updateCartItem = async (itemId: number, quantity: number) => {
  const response = await apiClient.post<CartApiResponse>(
    `/cart/update-item/${itemId}/`,
    { quantity }
  );
  return response.data;
};

export const removeCartItem = async (itemId: number) => {
  const response = await apiClient.post<CartApiResponse>(
    `/cart/remove-item/${itemId}/`,
    {}
  );
  return response.data;
};

export const clearCart = async () => {
  const response = await apiClient.post<CartApiResponse>("/cart/clear/", {});
  return response.data;
};
