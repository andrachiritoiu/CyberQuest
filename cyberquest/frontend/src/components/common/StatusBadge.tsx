import type { BadgeVariant } from "../ui/badge";
import { Badge } from "../ui/badge";
import type { DeviceRisk } from "../../types";

export type BadgeTone =
  | "success"
  | "warning"
  | "danger"
  | "info"
  | "violet"
  | "neutral";

const TONE_VARIANTS: Record<BadgeTone, BadgeVariant> = {
  success: "success",
  warning: "warning",
  danger: "destructive",
  info: "default",
  violet: "violet",
  neutral: "outline",
};

interface StatusBadgeProps {
  tone: BadgeTone;
  label: string;
}

export function StatusBadge({ tone, label }: StatusBadgeProps) {
  return (
    <Badge variant={TONE_VARIANTS[tone]}>
      <span
        aria-hidden="true"
        className="h-1.5 w-1.5 rounded-full bg-current shadow-[0_0_6px_currentColor]"
      />
      {label}
    </Badge>
  );
}

export function riskTone(risk: DeviceRisk): BadgeTone {
  switch (risk) {
    case "safe":
      return "success";
    case "attention":
      return "warning";
    case "high_risk":
      return "danger";
  }
}

export function statusTone(status: string): BadgeTone {
  switch (status.toLowerCase()) {
    case "secure":
      return "success";
    case "attention":
      return "warning";
    case "critical":
      return "danger";
    default:
      return "neutral";
  }
}

export function scanStatusTone(status: string): BadgeTone {
  switch (status.toLowerCase()) {
    case "running":
      return "info";
    case "completed":
      return "success";
    case "failed":
      return "danger";
    default:
      return "neutral";
  }
}

export function severityTone(severity: string): BadgeTone {
  switch (severity.toLowerCase()) {
    case "critical":
      return "danger";
    case "high":
      return "warning";
    case "medium":
      return "violet";
    case "low":
      return "info";
    case "info":
      return "neutral";
    default:
      return "neutral";
  }
}
