import apiClient from "./api.client";

export type Customer = {
  id: number;
  username: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  role: string;
};

export type UpdateProfilePayload = {
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string;
  address?: string;
};

export type ChangePasswordPayload = {
  current_password: string;
  new_password: string;
};

export const getCurrentUser = async () => {
  const response = await apiClient.get("/users/current/");
  return response.data;
};

export const updateProfile = async (payload: UpdateProfilePayload) => {
  const response = await apiClient.patch("/users/current/", payload);
  return response.data;
};

export const changePassword = async (payload: ChangePasswordPayload) => {
  const response = await apiClient.post("/auth/change-password/", payload);
  return response.data;
};

export const uploadAvatar = async (file: File) => {
  const formData = new FormData();
  formData.append("avatar", file);
  const response = await apiClient.patch("/users/current/", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data;
};

export const searchCustomers = async (q: string): Promise<Customer[]> => {
  const res = await apiClient.get("/users/customers/", { params: { q } });
  return Array.isArray(res.data) ? res.data : (res.data?.results ?? []);
};

export const getCustomerById = async (id: number): Promise<Customer> => {
  const res = await apiClient.get(`/users/${id}/`);
  return res.data;
};
