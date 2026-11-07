import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { isMockDataEnabled } from "../services/api";
import {
  fetchBackendNotifications,
  markBackendNotificationRead,
  type BackendNotification,
} from "../services/notificationService";
import { fetchScanHistory } from "../services/scanService";
import type {
  LocalizedText,
  ScanHistoryEntry,
  SecurityFinding,
} from "../types";

const READ_STORAGE_KEY = "cyberquest.notifications.read";
const MAX_NOTIFICATIONS = 24;

export type AppNotificationKind =
  | "finding"
  | "scan_completed"
  | "scan_failed"
  | "backend";

export interface AppNotification {
  id: string;
  kind: AppNotificationKind;
  scanId: string;
  timestamp: string;
  severity: string | null;
  finding: SecurityFinding | null;
  deviceName: string | null;
  networkName: string | null;
  /** Backend-provided localized message (real API mode). */
  message?: LocalizedText | null;
  eventType?: string | null;
  backendId?: number | null;
  read?: boolean;
}

interface NotificationsValue {
  notifications: AppNotification[];
  unreadCount: number;
  isLoading: boolean;
  error: Error | null;
  isRead: (id: string) => boolean;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  refresh: () => void;
}

const NotificationsContext = createContext<NotificationsValue | null>(null);

function readReadIds(): Set<string> {
  try {
    const raw = window.localStorage.getItem(READ_STORAGE_KEY);
    if (!raw) {
      return new Set();
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return new Set();
    }
    return new Set(parsed.filter((id): id is string => typeof id === "string"));
  } catch {
    return new Set();
  }
}

function persistReadIds(ids: Set<string>) {
  try {
    window.localStorage.setItem(
      READ_STORAGE_KEY,
      JSON.stringify([...ids].slice(-500)),
    );
  } catch {
    // Read state remains in memory when storage is unavailable.
  }
}

function isImportantSeverity(severity: string): boolean {
  const normalized = severity.toLowerCase();
  return normalized === "critical" || normalized === "high";
}

function timeValue(timestamp: string | null | undefined): number {
  const parsed = timestamp ? Date.parse(timestamp) : Number.NaN;
  return Number.isNaN(parsed) ? 0 : parsed;
}

function buildNotifications(entries: ScanHistoryEntry[]): AppNotification[] {
  const map = new Map<string, AppNotification>();

  for (const entry of entries) {
    const { scan, summary } = entry;
    const timestamp = scan?.meta.scannedAt ?? summary.scannedAt ?? "";
    const networkName = scan?.network.name ?? null;

    if (summary.status === "completed") {
      map.set(`scan:${summary.scan_id}:completed`, {
        id: `scan:${summary.scan_id}:completed`,
        kind: "scan_completed",
        scanId: summary.scan_id,
        timestamp,
        severity: null,
        finding: null,
        deviceName: null,
        networkName,
      });

      if (scan) {
        for (const finding of scan.findings) {
          if (!isImportantSeverity(finding.severity)) {
            continue;
          }
          const device = finding.deviceId
            ? (scan.devices.find((item) => item.id === finding.deviceId) ??
              null)
            : null;
          const id = `finding:${scan.scan_id}:${finding.id}`;
          map.set(id, {
            id,
            kind: "finding",
            scanId: scan.scan_id,
            timestamp,
            severity: finding.severity,
            finding,
            deviceName: device?.name ?? null,
            networkName,
          });
        }
      }
    } else if (summary.status === "failed") {
      map.set(`scan:${summary.scan_id}:failed`, {
        id: `scan:${summary.scan_id}:failed`,
        kind: "scan_failed",
        scanId: summary.scan_id,
        timestamp,
        severity: null,
        finding: null,
        deviceName: null,
        networkName,
      });
    }
  }

  return [...map.values()]
    .sort(
      (a, b) =>
        timeValue(b.timestamp) - timeValue(a.timestamp) ||
        a.id.localeCompare(b.id, "en"),
    )
    .slice(0, MAX_NOTIFICATIONS);
}

function mapBackendNotification(
  notification: BackendNotification,
): AppNotification {
  return {
    id: `backend:${notification.id}`,
    kind: "backend",
    scanId: notification.scanId,
    timestamp: notification.createdAt,
    severity: notification.severity,
    finding: null,
    deviceName: null,
    networkName: null,
    message: {
      ro: notification.messageRo,
      en: notification.messageEn,
    },
    eventType: notification.eventType,
    backendId: notification.id,
    read: notification.read,
  };
}

export function NotificationsProvider({ children }: { children: ReactNode }) {
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [readIds, setReadIds] = useState<Set<string>>(readReadIds);
  const [requestId, setRequestId] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setError(null);

    const loading = isMockDataEnabled()
      ? fetchScanHistory(requestId > 0).then((entries) =>
          buildNotifications(entries),
        )
      : fetchBackendNotifications().then((items) => {
          const backendReadIds = items
            .filter((item) => item.read)
            .map((item) => `backend:${item.id}`);
          if (backendReadIds.length > 0) {
            setReadIds((current) => {
              const next = new Set(current);
              for (const id of backendReadIds) {
                next.add(id);
              }
              persistReadIds(next);
              return next;
            });
          }
          return items.map(mapBackendNotification);
        });

    loading
      .then((items) => {
        if (!cancelled) {
          setNotifications(items);
          setIsLoading(false);
        }
      })
      .catch((reason: unknown) => {
        if (!cancelled) {
          setNotifications([]);
          setIsLoading(false);
          setError(
            reason instanceof Error ? reason : new Error(String(reason)),
          );
        }
      });

    return () => {
      cancelled = true;
    };
  }, [requestId]);

  const markAsRead = useCallback(
    async (id: string) => {
      const notification = notifications.find((item) => item.id === id);
      if (notification?.backendId) {
        try {
          await markBackendNotificationRead(notification.backendId);
        } catch (reason) {
          setError(
            reason instanceof Error ? reason : new Error(String(reason)),
          );
          return;
        }
      }
      setReadIds((current) => {
        if (current.has(id)) {
          return current;
        }
        const next = new Set(current);
        next.add(id);
        persistReadIds(next);
        return next;
      });
    },
    [notifications],
  );

  const markAllAsRead = useCallback(async () => {
    const unread = notifications.filter(
      (notification) => !readIds.has(notification.id),
    );
    const results = await Promise.allSettled(
      unread.map((notification) =>
        notification.backendId
          ? markBackendNotificationRead(notification.backendId)
          : Promise.resolve(),
      ),
    );
    const succeeded = unread.filter(
      (_, index) => results[index]?.status === "fulfilled",
    );
    setReadIds((current) => {
      const next = new Set(current);
      for (const notification of succeeded) {
        next.add(notification.id);
      }
      persistReadIds(next);
      return next;
    });
    if (results.some((result) => result.status === "rejected")) {
      setError(new Error("Some notifications could not be marked as read."));
    }
  }, [notifications, readIds]);

  const isRead = useCallback((id: string) => readIds.has(id), [readIds]);
  const unreadCount = useMemo(
    () =>
      notifications.reduce(
        (count, notification) =>
          readIds.has(notification.id) ? count : count + 1,
        0,
      ),
    [notifications, readIds],
  );
  const refresh = useCallback(() => {
    setRequestId((current) => current + 1);
  }, []);

  const value = useMemo(
    () => ({
      notifications,
      unreadCount,
      isLoading,
      error,
      isRead,
      markAsRead,
      markAllAsRead,
      refresh,
    }),
    [
      notifications,
      unreadCount,
      isLoading,
      error,
      isRead,
      markAsRead,
      markAllAsRead,
      refresh,
    ],
  );

  return (
    <NotificationsContext.Provider value={value}>
      {children}
    </NotificationsContext.Provider>
  );
}

export function useNotifications(): NotificationsValue {
  const context = useContext(NotificationsContext);
  if (!context) {
    throw new Error(
      "useNotifications must be used inside NotificationsProvider.",
    );
  }
  return context;
}
