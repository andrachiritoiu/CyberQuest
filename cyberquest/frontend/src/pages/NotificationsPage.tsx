import {
  Bell,
  CheckCheck,
  ChevronRight,
  RefreshCw,
} from "lucide-react";
import { Link } from "react-router-dom";
import { EmptyPanel } from "../components/common/EmptyPanel";
import { LoadingState } from "../components/common/LoadingState";
import { Notification } from "../components/common/Notification";
import { PageHeader } from "../components/common/PageHeader";
import { NotificationItemContent } from "../components/notifications/NotificationItemContent";
import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import { useNotifications } from "../contexts/NotificationsContext";
import { usePreferences } from "../contexts/PreferencesContext";
import { useTranslation } from "../hooks/useTranslation";
import { isMockDataEnabled } from "../services/api";

export function NotificationsPage() {
  const { mode } = usePreferences();
  const { t } = useTranslation();
  const mocksEnabled = isMockDataEnabled();
  const {
    notifications,
    unreadCount,
    isLoading,
    error,
    isRead,
    markAsRead,
    markAllAsRead,
    refresh,
  } = useNotifications();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t(
          mode === "family"
            ? "header.familySpace"
            : "header.enterpriseSpace",
        )}
        title={t("notifications.title")}
        description={t("notifications.subtitle")}
        icon={Bell}
        actions={
          <>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={refresh}
              disabled={isLoading}
            >
              <RefreshCw
                className={isLoading ? "animate-spin" : ""}
                aria-hidden="true"
              />
              {t("scan.list.refresh")}
            </Button>
            {unreadCount > 0 ? (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={markAllAsRead}
              >
                <CheckCheck aria-hidden="true" />
                {t("notifications.markAllRead")}
              </Button>
            ) : null}
          </>
        }
      />

      <Notification
        tone="info"
        title={t("notifications.generatedNoteTitle")}
        body={t(
          mocksEnabled
            ? "notifications.generatedNote"
            : "notifications.backendNote",
        )}
      />

      {isLoading ? (
        <LoadingState />
      ) : error ? (
        <Notification
          tone="error"
          title={t("notifications.errorTitle")}
          body={t("notifications.errorBody")}
        >
          <Button type="button" variant="outline" size="sm" onClick={refresh}>
            {t("common.retry")}
          </Button>
        </Notification>
      ) : notifications.length === 0 ? (
        <EmptyPanel
          icon={Bell}
          title={t("notifications.emptyTitle")}
          body={t("notifications.emptyBody")}
        />
      ) : (
        <div className="space-y-2">
          {notifications.map((notification) => {
            const unread = !isRead(notification.id);
            return (
              <Card
                key={notification.id}
                className={`relative p-4 ${
                  unread ? "border-aqua-400/30" : ""
                }`}
              >
                {unread ? (
                  <span
                    aria-hidden="true"
                    className="absolute inset-y-3 left-0 w-1 rounded-r-full bg-aqua-400"
                  />
                ) : null}
                <NotificationItemContent
                  notification={notification}
                  mode={mode}
                  unread={unread}
                />
                <div className="mt-3 flex flex-wrap justify-end gap-2 border-t border-line/50 pt-3">
                  <Button asChild variant="secondary" size="sm">
                    <Link
                      to={`/scan/${encodeURIComponent(notification.scanId)}`}
                      onClick={() => markAsRead(notification.id)}
                    >
                      {t("notifications.viewScan")}
                      <ChevronRight aria-hidden="true" />
                    </Link>
                  </Button>
                  {unread ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => markAsRead(notification.id)}
                    >
                      {t("notifications.markRead")}
                    </Button>
                  ) : null}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
