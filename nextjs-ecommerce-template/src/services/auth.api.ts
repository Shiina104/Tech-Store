import axios from "axios";
import { saveTokens, clearAuth, getAccessToken, getRefreshToken } from "./api.client";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export type AuthUser = {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  role: string;
  phone?: string;
  avatar?: string;
  address?: string;
  staff_profile?: {
    id?: number;
    branch?: number | null;
    full_name?: string | null;
    employee_code?: string | null;
  } | null;
};

export type AuthResponse = {
  user: AuthUser;
  access: string;
  refresh: string;
};

export type RegisterPayload = {
  username: string;
  email: string;
  password: string;
  first_name?: string;
  last_name?: string;
  phone?: string;
};

export type LoginPayload = {
  username: string;
  password: string;
};

export const authRegister = async (payload: RegisterPayload): Promise<AuthResponse> => {
  const response = await axios.post<AuthResponse>(`${API_URL}/auth/register/`, payload);
  return response.data;
};

export const authLogin = async (payload: LoginPayload): Promise<AuthResponse> => {
  const response = await axios.post<AuthResponse>(`${API_URL}/auth/login/`, payload);
  return response.data;
};

export const authLogout = async (refreshToken: string): Promise<void> => {
  await axios.post(`${API_URL}/auth/logout/`, { refresh: refreshToken });
};

// Re-export storage helpers so callers don't need to import from two places
export { saveTokens, clearAuth as clearTokens, getAccessToken, getRefreshToken };

export const saveUser = (user: AuthUser): void => {
  if (typeof window === "undefined") return;
  sessionStorage.setItem("auth_user", JSON.stringify(user));
};

export const getStoredUser = (): AuthUser | null => {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem("auth_user");
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
};

