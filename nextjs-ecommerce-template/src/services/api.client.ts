/**
 * Central Axios instance with automatic JWT attach + silent token refresh.
 *
 * Storage: sessionStorage  → each browser tab has its own session,
 * so multiple accounts can be logged in simultaneously across tabs.
 */
import axios, { AxiosRequestConfig } from "axios";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

// ----- Storage helpers (sessionStorage for per-tab isolation) ----------------

const isBrowser = () => typeof window !== "undefined";

export const getAccessToken = (): string | null => {
  if (!isBrowser()) return null;
  return sessionStorage.getItem("access_token");
};

export const getRefreshToken = (): string | null => {
  if (!isBrowser()) return null;
  return sessionStorage.getItem("refresh_token");
};

export const saveTokens = (access: string, refresh: string): void => {
  if (!isBrowser()) return;
  sessionStorage.setItem("access_token", access);
  sessionStorage.setItem("refresh_token", refresh);
};

export const clearAuth = (): void => {
  if (!isBrowser()) return;
  sessionStorage.removeItem("access_token");
  sessionStorage.removeItem("refresh_token");
  sessionStorage.removeItem("auth_user");
};

// ----- Axios instance --------------------------------------------------------

const apiClient = axios.create({
  baseURL: API_URL,
});

// Attach token on every request
apiClient.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) {
    config.headers.set("Authorization", `Bearer ${token}`);
  }
  return config;
});

// Queue for concurrent requests that hit 401 while a refresh is in progress
let isRefreshing = false;
type QueueEntry = { resolve: (token: string) => void; reject: (err: unknown) => void };
let failedQueue: QueueEntry[] = [];

const processQueue = (error: unknown, token: string | null) => {
  failedQueue.forEach((entry) => {
    if (error) entry.reject(error);
    else entry.resolve(token!);
  });
  failedQueue = [];
};

// On 401: try to refresh once, retry the original request; otherwise log out
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config as AxiosRequestConfig & { _retry?: boolean };

    if (error.response?.status !== 401 || original._retry) {
      return Promise.reject(error);
    }

    if (isRefreshing) {
      // Queue this request until the refresh completes
      return new Promise<string>((resolve, reject) => {
        failedQueue.push({ resolve, reject });
      })
        .then((token) => {
          original.headers = { ...(original.headers ?? {}), Authorization: `Bearer ${token}` };
          return apiClient(original);
        })
        .catch((err) => Promise.reject(err));
    }

    original._retry = true;
    isRefreshing = true;

    const refreshToken = getRefreshToken();
    if (!refreshToken) {
      // No token at all — user is simply not logged in, let the error propagate silently
      isRefreshing = false;
      return Promise.reject(error);
    }

    try {
      const { data } = await axios.post(`${API_URL}/auth/token/refresh/`, {
        refresh: refreshToken,
      });
      const newAccess: string = data.access;
      saveTokens(newAccess, refreshToken);
      processQueue(null, newAccess);
      original.headers = { ...(original.headers ?? {}), Authorization: `Bearer ${newAccess}` };
      return apiClient(original);
    } catch (refreshError) {
      // Had a refresh token but it's now invalid → session truly expired → force re-login
      processQueue(refreshError, null);
      clearAuth();
      if (isBrowser()) window.location.href = "/signin";
      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  }
);

export default apiClient;
