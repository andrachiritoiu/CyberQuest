import {
  AlertTriangle,
  CheckCircle2,
  Info,
  ShieldAlert,
  type LucideIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import type { AppNotification } from "../../contexts/NotificationsContext";
import { useTranslation } from "../../hooks/useTranslation";
import type { TranslationKey } from "../../i18n";
import { formatDateTime, localizeText } from "../../lib/format";
import { getSeverityLabel } from "../../lib/labels";
import type { AppMode } from "../../types";
import { severityTone, StatusBadge } from "../common/StatusBadge";

const ICON_TILES: Record<string, string> = {
  findingCritical: "bg-berry-400/10 text-berry-400 ring-berry-400/25",
  findingHigh: "bg-amber-400/10 text-amber-300 ring-amber-400/25",
  findingOther: "bg-aqua-400/10 text-aqua-300 ring-aqua-400/25",
  completed: "bg-mint-400/10 text-mint-400 ring-mint-400/25",
  failed: "bg-berry-400/10 text-berry-400 ring-berry-400/25",
  score: "bg-amber-400/10 text-amber-300 ring-amber-400/25",
  inventory: "bg-aqua-400/10 text-aqua-300 ring-aqua-400/25",
  resolved: "bg-mint-400/10 text-mint-400 ring-mint-400/25",
};

const BACKEND_EVENT_KEYS: Record<string, TranslationKey> = {
  HIGH_FINDING: "notifications.event.highFinding",
  SCORE_BELOW_THRESHOLD: "notifications.event.scoreBelow",
  NEW_DEVICE: "notifications.event.newDevice",
  NEW_PORT: "notifications.event.newPort",
  FINDING_RESOLVED: "notifications.event.findingResolved",
};

interface NotificationItemContentProps {
  notification: AppNotification;
  mode: AppMode;
  unread?: boolean;
  compact?: boolean;
}

export function NotificationItemContent({
  notification,
  mode,
  unread = false,
  compact = false,
}: NotificationItemContentProps) {
  const { t, language } = useTranslation();
  const finding = notification.finding;
  let title = "";
  let body = "";
  let badge: ReactNode = null;
  let Icon: LucideIcon = CheckCircle2;
  let iconClass = ICON_TILES.completed;

  if (notification.kind === "backend" && notification.message) {
    const eventType = notification.eventType ?? "";
    title = t(BACKEND_EVENT_KEYS[eventType] ?? "notifications.event.generic");
    body = localizeText(notification.message, language);
    const severity = notification.severity;
    const severityLabel = severity
      ? getSeverityLabel(severity, language, mode)
      : null;
    badge = severityLabel ? (
      <StatusBadge
        tone={severityTone(severity ?? "")}
        label={severityLabel}
      />
    ) : (
      <StatusBadge tone="neutral" label={t("notifications.typeAlert")} />
    );

    if (eventType === "FINDING_RESOLVED") {
      Icon = CheckCircle2;
      iconClass = ICON_TILES.resolved;
    } else if (eventType === "SCORE_BELOW_THRESHOLD") {
      Icon = AlertTriangle;
      iconClass = ICON_TILES.score;
    } else if (eventType === "NEW_DEVICE" || eventType === "NEW_PORT") {
      Icon = Info;
      iconClass = ICON_TILES.inventory;
    } else {
      Icon = ShieldAlert;
      iconClass =
        severity === "high" || severity === "critical"
          ? ICON_TILES.findingHigh
          : ICON_TILES.findingOther;
    }
  } else if (notification.kind === "finding" && finding) {
    const severityLabel = getSeverityLabel(
      finding.severity,
      language,
      mode,
    );
    title =
      mode === "family"
        ? t("notifications.findingTitleFamily")
        : t("notifications.findingTitleEnterprise", {
            severity: severityLabel,
          });
    body =
      localizeText(
        mode === "family" ? finding.familyTitle : finding.title,
        language,
      ) || localizeText(finding.title, language);
    badge = (
      <StatusBadge
        tone={severityTone(finding.severity)}
        label={severityLabel}
      />
    );
    Icon = ShieldAlert;
    const severity = finding.severity.toLowerCase();
    iconClass =
      severity === "critical"
        ? ICON_TILES.findingCritical
        : severity === "high"
          ? ICON_TILES.findingHigh
          : ICON_TILES.findingOther;
  } else if (notification.kind === "scan_completed") {
    title = t("notifications.scanCompletedTitle");
    body = t("notifications.scanCompletedBody", {
      network: notification.networkName ?? notification.scanId,
    });
    badge = (
      <StatusBadge
        tone="success"
        label={t("notifications.typeCompleted")}
      />
    );
    Icon = CheckCircle2;
    iconClass = ICON_TILES.completed;
  } else if (notification.kind === "scan_failed") {
    title = t("notifications.scanFailedTitle");
    body = t("notifications.scanFailedBody", {
      network: notification.networkName ?? notification.scanId,
    });
    badge = (
      <StatusBadge
        tone="danger"
        label={t("notifications.typeFailed")}
      />
    );
    Icon = AlertTriangle;
    iconClass = ICON_TILES.failed;
  }

  const meta = [
    notification.deviceName,
    notification.networkName ??
      (notification.kind === "backend" ? notification.scanId : null),
    notification.timestamp
      ? formatDateTime(notification.timestamp, language)
      : t("common.notProvided"),
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="flex w-full items-start gap-3">
      <span
        className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ring-1 ring-inset ${iconClass}`}
      >
        <Icon className="h-4 w-4" aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p
            className={`${
              compact ? "text-xs" : "text-sm"
            } font-semibold leading-snug text-ink-100`}
          >
            {title}
          </p>
          {badge}
        </div>
        {body ? (
          <p
            className={`mt-1 leading-relaxed text-ink-400 ${
              compact
                ? "line-clamp-1 text-[11px]"
                : "line-clamp-2 text-xs"
            }`}
          >
            {body}
          </p>
        ) : null}
        <p className="mt-1 truncate text-[10px] text-ink-500">{meta}</p>
      </div>
      {unread ? (
        <>
          <span
            aria-hidden="true"
            className="mt-1 h-2 w-2 shrink-0 rounded-full bg-aqua-400"
          />
          <span className="sr-only">{t("notifications.unreadLabel")}</span>
        </>
      ) : null}
    </div>
  );
}
