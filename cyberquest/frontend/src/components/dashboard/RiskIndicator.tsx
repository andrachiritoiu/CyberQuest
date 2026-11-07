import {
  AlertTriangle,
  LoaderCircle,
  ShieldAlert,
  ShieldCheck,
  ShieldQuestion,
  type LucideIcon,
} from "lucide-react";
import { useTranslation } from "../../hooks/useTranslation";
import { getSecurityStatusLabel } from "../../lib/labels";
import type { AppMode, ScanResult } from "../../types";
import { Card } from "../ui/card";

interface RiskPresentation {
  icon: LucideIcon;
  iconClass: string;
  spin?: boolean;
  label: string;
  body: string;
}

interface RiskIndicatorProps {
  scan: ScanResult;
  mode: AppMode;
}

export function RiskIndicator({ scan, mode }: RiskIndicatorProps) {
  const { t, language } = useTranslation();
  let presentation: RiskPresentation;

  if (scan.status === "running") {
    presentation = {
      icon: LoaderCircle,
      iconClass: "bg-aqua-400/10 text-aqua-300 ring-aqua-400/25",
      spin: true,
      label: t("risk.running"),
      body: t(
        mode === "family" ? "risk.runningFamily" : "risk.runningEnterprise",
      ),
    };
  } else if (scan.status === "failed") {
    presentation = {
      icon: ShieldAlert,
      iconClass: "bg-berry-400/10 text-berry-400 ring-berry-400/25",
      label: t("risk.failed"),
      body: t(
        mode === "family" ? "risk.failedFamily" : "risk.failedEnterprise",
      ),
    };
  } else if (scan.status !== "completed") {
    presentation = {
      icon: ShieldQuestion,
      iconClass: "bg-white/5 text-ink-300 ring-line/80",
      label: t("scan.unknown.title"),
      body: t("scan.unknown.body"),
    };
  } else {
    const score = scan.score;
    const status = score?.status?.toLowerCase() ?? "";
    const statusLabel = status ? getSecurityStatusLabel(status, language) : null;

    if (!score || score.value === null || !statusLabel) {
      presentation = {
        icon: ShieldQuestion,
        iconClass: "bg-white/5 text-ink-300 ring-line/80",
        label: t("risk.unavailable"),
        body: t("risk.unavailableBody"),
      };
    } else if (status === "secure") {
      presentation = {
        icon: ShieldCheck,
        iconClass: "bg-mint-400/10 text-mint-400 ring-mint-400/25",
        label: statusLabel,
        body: t(
          mode === "family" ? "risk.secureFamily" : "risk.secureEnterprise",
        ),
      };
    } else if (status === "attention") {
      presentation = {
        icon: AlertTriangle,
        iconClass: "bg-amber-400/10 text-amber-300 ring-amber-400/25",
        label: statusLabel,
        body: t(
          mode === "family" ? "risk.attentionFamily" : "risk.attentionEnterprise",
        ),
      };
    } else if (status === "critical") {
      presentation = {
        icon: ShieldAlert,
        iconClass: "bg-berry-400/10 text-berry-400 ring-berry-400/25",
        label: statusLabel,
        body: t(
          mode === "family" ? "risk.criticalFamily" : "risk.criticalEnterprise",
        ),
      };
    } else {
      presentation = {
        icon: ShieldQuestion,
        iconClass: "bg-white/5 text-ink-300 ring-line/80",
        label: t("risk.unavailable"),
        body: t("risk.unavailableBody"),
      };
    }
  }

  const Icon = presentation.icon;

  return (
    <Card className="cq-hero-card relative flex h-full flex-col overflow-hidden p-6 sm:p-7">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-12 -top-14 h-40 w-40 rounded-full border border-line/40"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-2 -top-4 h-24 w-24 rounded-full border border-line/30"
      />

      <div className="relative flex items-center justify-between gap-2">
        <p className="cq-eyebrow">{t("risk.kicker")}</p>
        {presentation.spin ? (
          <span className="inline-flex items-center gap-1.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-aqua-300">
            <span className="h-1.5 w-1.5 rounded-full bg-aqua-400 cq-live-dot" />
            {t("risk.running")}
          </span>
        ) : null}
      </div>

      <div className="relative mt-5 flex items-start gap-4">
        <span
          className={`grid h-14 w-14 shrink-0 place-items-center rounded-2xl ring-1 ring-inset ${presentation.iconClass}`}
        >
          <Icon
            className={`h-7 w-7 ${presentation.spin ? "animate-spin" : ""}`}
            aria-hidden="true"
          />
        </span>
        <div className="min-w-0">
          <p className="text-xl font-semibold tracking-tight text-white sm:text-2xl">
            {presentation.label}
          </p>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-ink-300">
            {presentation.body}
          </p>
        </div>
      </div>

      <div className="mt-auto pt-6">
        <div className="h-px bg-gradient-to-r from-line/80 via-line/40 to-transparent" />
        {scan.status === "completed" ? (
          <p className="mt-3 flex items-center gap-2 text-[11px] text-ink-500">
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 rounded-full bg-aqua-400"
            />
            {t(
              mode === "family"
                ? "risk.familyFooter"
                : "risk.enterpriseFooter",
              {
                devices: scan.deviceSummary.total,
                findings: scan.findingSummary.total,
              },
            )}
          </p>
        ) : null}
      </div>
    </Card>
  );
}
