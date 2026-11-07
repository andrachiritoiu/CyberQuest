import { apiRequest } from "./api";

const NOTIFICATIONS_ENDPOINT = "/api/notifications";

interface ApiNotification {
  id: number;
  scan_id: number;
  event_type: string;
  subject_key?: string | null;
  severity?: string | null;
  category?: string | null;
  read: boolean;
  created_at: string;
  message_ro: string;
  message_en: string;
}

export interface BackendNotification {
  id: number;
  scanId: string;
  eventType: string;
  severity: string | null;
  category: string | null;
  read: boolean;
  createdAt: string;
  messageRo: string;
  messageEn: string;
}

export async function fetchBackendNotifications(): Promise<
  BackendNotification[]
> {
  const raw = await apiRequest<ApiNotification[]>(NOTIFICATIONS_ENDPOINT);
  if (!Array.isArray(raw)) {
    return [];
  }
  return raw
    .filter(
      (item) =>
        typeof item.id === "number" &&
        typeof item.scan_id === "number" &&
        typeof item.created_at === "string",
    )
    .map((item) => ({
      id: item.id,
      scanId: String(item.scan_id),
      eventType: item.event_type ?? "ALERT",
      severity: item.severity ?? null,
      category: item.category ?? null,
      read: Boolean(item.read),
      createdAt: item.created_at,
      messageRo: item.message_ro ?? "",
      messageEn: item.message_en ?? "",
    }));
}

/** POST /api/notifications/{id}/read — the API client adds the confirm header. */
export async function markBackendNotificationRead(
  id: number,
): Promise<void> {
  await apiRequest<void>(
    `${NOTIFICATIONS_ENDPOINT}/${encodeURIComponent(String(id))}/read`,
    { method: "POST" },
  );
}
