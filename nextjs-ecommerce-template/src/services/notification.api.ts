import apiClient from "./api.client";

export type AppNotification = {
  id: number;
  user: number;
  title: string;
  message: string;
  notification_type: "order" | "queue" | "repair" | "warranty" | "system";
  is_read: boolean;
  read_at: string | null;
  link: string | null;
  metadata: Record<string, unknown> | null;
  active: boolean;
  created_at: string;
  updated_at: string;
};

export const fetchNotifications = async (): Promise<AppNotification[]> => {
  const res = await apiClient.get("/notifications/");
  // Support both paginated and non-paginated responses
  return Array.isArray(res.data) ? res.data : (res.data?.results ?? []);
};

export const markNotificationRead = async (id: number): Promise<AppNotification> => {
  const res = await apiClient.patch(`/notifications/${id}/`, { is_read: true });
  return res.data;
};
