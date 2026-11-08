import type { ReactElement } from "react";
import {
  AlertTriangle,
  Camera,
  HelpCircle,
  Info,
  Laptop,
  Monitor,
  Printer,
  Router,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Tv,
  type LucideIcon,
} from "lucide-react";
import type { TranslationKey } from "../../i18n";
import type { DeviceCategory, DeviceRisk, Language } from "../../types";
import { useTranslation } from "../../hooks/useTranslation";
import { getSeverityLabel } from "../../lib/labels";
import type { TopologyRisk } from "../../lib/topology";
import { Badge, type BadgeVariant } from "../ui/badge";
import type { BadgeTone } from "../common/StatusBadge";

const CATEGORY_ICONS: Record<DeviceCategory, LucideIcon> = {
  router: Router,
  laptop: Laptop,
  smartphone: Smartphone,
  tv: Tv,
  camera: Camera,
  printer: Printer,
  other: Monitor,
};

const RISK_LABEL_KEYS: Record<DeviceRisk, TranslationKey> = {
  safe: "risk.safe",
  attention: "risk.attention",
  high_risk: "risk.highRisk",
};

const TONE_VARIANTS: Record<BadgeTone, BadgeVariant> = {
  success: "success",
  warning: "warning",
  danger: "destructive",
  info: "default",
  violet: "violet",
  neutral: "outline",
};

export function TopologyDeviceIcon({
  category,
  className,
}: {
  category: DeviceCategory;
  className?: string;
}) {
  const Icon = CATEGORY_ICONS[category] ?? Monitor;
  return <Icon aria-hidden="true" className={className} />;
}

export function topologyRiskTone(risk: TopologyRisk): BadgeTone {
  if (risk.kind === "deviceRisk") {
    switch (risk.risk) {
      case "safe":
        return "success";
      case "attention":
        return "warning";
      case "high_risk":
        return "danger";
    }
  }
  if (risk.kind === "findingSeverity") {
    switch (risk.severity.toLowerCase()) {
      case "critical":
        return "danger";
      case "high":
        return "warning";
      case "medium":
        return "violet";
      case "low":
        return "info";
      default:
        return "neutral";
    }
  }
  return "neutral";
}

/** Returns a translation key for unassessed findings, otherwise a label. */
export function topologyRiskText(
  risk: TopologyRisk,
  language: Language,
): string {
  if (risk.kind === "deviceRisk") {
    return RISK_LABEL_KEYS[risk.risk];
  }
  if (risk.kind === "findingSeverity") {
    return getSeverityLabel(risk.severity, language, "enterprise");
  }
  return "topology.risk.unassessed";
}

export function TopologyRiskBadge({
  risk,
  className = "",
}: {
  risk: TopologyRisk;
  className?: string;
}) {
  const { t, language } = useTranslation();
  const text = topologyRiskText(risk, language);
  const label =
    risk.kind === "none"
      ? t("topology.risk.unassessed")
      : risk.kind === "deviceRisk"
        ? t(text as TranslationKey)
        : text;

  return (
    <Badge
      variant={TONE_VARIANTS[topologyRiskTone(risk)]}
      className={`gap-1 px-2 py-0.5 text-[10px] ${className}`}
    >
      <span
        aria-hidden="true"
        className="h-1.5 w-1.5 rounded-full bg-current shadow-[0_0_5px_currentColor]"
      />
      {label}
    </Badge>
  );
}

export function TopologyRiskIcon({
  risk,
  className,
}: {
  risk: TopologyRisk;
  className?: string;
}): ReactElement {
  if (risk.kind === "deviceRisk") {
    if (risk.risk === "safe") {
      return <ShieldCheck aria-hidden="true" className={className} />;
    }
    if (risk.risk === "high_risk") {
      return <ShieldAlert aria-hidden="true" className={className} />;
    }
    return <AlertTriangle aria-hidden="true" className={className} />;
  }
  if (risk.kind === "findingSeverity") {
    switch (risk.severity.toLowerCase()) {
      case "critical":
      case "high":
        return <ShieldAlert aria-hidden="true" className={className} />;
      case "medium":
        return <AlertTriangle aria-hidden="true" className={className} />;
      case "low":
      case "info":
        return <Info aria-hidden="true" className={className} />;
      default:
        return <HelpCircle aria-hidden="true" className={className} />;
    }
  }
  return <HelpCircle aria-hidden="true" className={className} />;
}
