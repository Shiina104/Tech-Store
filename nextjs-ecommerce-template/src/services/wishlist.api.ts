import apiClient from "./api.client";

export type WishlistApiItem = {
  id: number;
  product: number;
  product_name: string;
  product_selling_price: string;
  product_image: string | null;
  stock_quantity: number;
  active: boolean;
};

export type WishlistApiResponse = {
  id: number;
  customer: number;
  items: WishlistApiItem[];
  total_items: number;
  created_at: string;
  updated_at: string;
};

export const getMyWishlist = async () => {
  const response = await apiClient.get<WishlistApiResponse>("/wishlist/my-wishlist/");
  return response.data;
};

export const addWishlistItem = async (productId: number) => {
  const response = await apiClient.post<WishlistApiResponse>("/wishlist/add-item/", {
    product_id: productId,
  });
  return response.data;
};

export const removeWishlistItem = async (itemId: number) => {
  const response = await apiClient.post<WishlistApiResponse>(
    `/wishlist/remove-item/${itemId}/`,
    {}
  );
  return response.data;
};

export const clearWishlist = async () => {
  const response = await apiClient.post<WishlistApiResponse>("/wishlist/clear/", {});
  return response.data;
};
