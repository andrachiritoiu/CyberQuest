import { Bell, ChevronRight } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useNotifications } from "../../contexts/NotificationsContext";
import { usePreferences } from "../../contexts/PreferencesContext";
import { useTranslation } from "../../hooks/useTranslation";
import { Button } from "../ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../ui/dropdown-menu";
import { NotificationItemContent } from "./NotificationItemContent";

export function NotificationBell() {
  const { mode } = usePreferences();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const {
    notifications,
    unreadCount,
    isLoading,
    error,
    isRead,
    markAsRead,
    markAllAsRead,
  } = useNotifications();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="icon"
          aria-label={t("notifications.aria", { count: unreadCount })}
          className="relative"
        >
          <Bell className="size-4" aria-hidden="true" />
          {unreadCount > 0 ? (
            <span className="pointer-events-none absolute -right-1.5 -top-1.5 grid min-h-4.5 min-w-4.5 place-items-center rounded-full bg-berry-400 px-1 text-[9px] font-bold leading-none text-night-950 ring-2 ring-night-950">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          ) : null}
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        className="w-[22rem] max-w-[calc(100vw-2rem)] p-0"
      >
        <div className="flex items-center justify-between gap-2 border-b border-line/60 px-3 py-2.5">
          <p className="text-sm font-semibold text-white">
            {t("notifications.title")}
          </p>
          {unreadCount > 0 ? (
            <button
              type="button"
              onClick={markAllAsRead}
              className="focus-ring rounded-md px-1.5 py-1 text-[10px] font-semibold text-aqua-300 transition-colors hover:bg-white/5"
            >
              {t("notifications.markAllRead")}
            </button>
          ) : null}
        </div>

        <div className="max-h-80 overflow-y-auto p-1.5">
          {isLoading ? (
            <p
              role="status"
              className="px-3 py-6 text-center text-xs text-ink-500"
            >
              {t("notifications.loading")}
            </p>
          ) : error ? (
            <p
              role="alert"
              className="px-3 py-6 text-center text-xs text-ink-500"
            >
              {t("notifications.errorTitle")}
            </p>
          ) : notifications.length === 0 ? (
            <div className="px-4 py-6 text-center">
              <Bell
                className="mx-auto h-5 w-5 text-ink-500"
                aria-hidden="true"
              />
              <p className="mt-2 text-sm font-medium text-ink-200">
                {t("notifications.emptyTitle")}
              </p>
              <p className="mt-1 text-xs text-ink-500">
                {t("notifications.emptyBody")}
              </p>
            </div>
          ) : (
            notifications.slice(0, 4).map((notification) => (
              <DropdownMenuItem
                key={notification.id}
                onSelect={() => {
                  markAsRead(notification.id);
                  navigate(
                    `/scan/${encodeURIComponent(notification.scanId)}`,
                  );
                }}
                className="items-start p-2.5"
              >
                <NotificationItemContent
                  notification={notification}
                  mode={mode}
                  unread={!isRead(notification.id)}
                  compact
                />
              </DropdownMenuItem>
            ))
          )}
        </div>

        <div className="border-t border-line/60 p-1.5">
          <DropdownMenuItem asChild>
            <Link
              to="/notifications"
              className="flex items-center justify-between px-2.5 py-2 text-xs font-semibold text-aqua-300"
            >
              {t("notifications.viewAll")}
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </DropdownMenuItem>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
