import { ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";
import { useTranslation } from "../../hooks/useTranslation";
import { localizeText } from "../../lib/format";
import { getSeverityLabel } from "../../lib/labels";
import type { AppMode, Device, SecurityFinding } from "../../types";
import { severityTone, StatusBadge } from "../common/StatusBadge";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { Card } from "../ui/card";

const SEVERITY_ACCENTS: Record<string, string> = {
  critical: "bg-berry-400",
  high: "bg-amber-300",
  medium: "bg-violette-400",
  low: "bg-aqua-400",
  info: "bg-ink-400",
};

interface FindingCardProps {
  finding: SecurityFinding;
  device?: Device;
  mode: AppMode;
  /** Optional deep link to the finding evidence workspace. */
  detailHref?: string;
}

export function FindingCard({
  finding,
  device,
  mode,
  detailHref,
}: FindingCardProps) {
  const { t, language } = useTranslation();
  const title =
    mode === "family"
      ? localizeText(finding.familyTitle, language) ||
        localizeText(finding.title, language)
      : localizeText(finding.title, language);
  const description =
    mode === "family"
      ? localizeText(finding.familyDescription, language) ||
        localizeText(finding.description, language)
      : localizeText(finding.description, language);
  const recommendation =
    mode === "family"
      ? localizeText(finding.familyRecommendation, language) ||
        localizeText(finding.recommendation, language)
      : localizeText(finding.recommendation, language);
  const accent =
    SEVERITY_ACCENTS[finding.severity.toLowerCase()] ?? "bg-ink-400";

  return (
    <Card className="relative flex h-full flex-col overflow-hidden p-5">
      <span
        aria-hidden="true"
        className={`absolute inset-y-4 left-0 w-1 rounded-r-full ${accent}`}
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <StatusBadge
          tone={severityTone(finding.severity)}
          label={getSeverityLabel(finding.severity, language, mode)}
        />
        {mode === "enterprise" && finding.code ? (
          <Badge variant="outline" className="font-mono text-[10px]">
            {finding.code}
          </Badge>
        ) : null}
      </div>

      <h3 className="mt-3 text-base font-semibold leading-snug text-white">
        {title || t("findings.detailsUnavailable")}
      </h3>
      <p className="mt-1 truncate text-xs text-ink-500">
        {device ? (
          <>
            {device.name}
            {device.hostname ? (
              <>
                {" · "}
                <span className="font-mono">{device.hostname}</span>
              </>
            ) : null}
          </>
        ) : (
          t("findings.noAsset")
        )}
      </p>

      {description ? (
        <p className="mt-3 text-sm leading-relaxed text-ink-300">
          {description}
        </p>
      ) : null}

      {recommendation ? (
        <div className="mt-auto pt-4">
          <div className="rounded-xl border border-line/60 bg-night-800/40 p-3.5">
            <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-aqua-300">
              {t("action.recommended")}
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-200">
              {recommendation}
            </p>
          </div>
        </div>
      ) : (
        <p className="mt-auto pt-4 text-xs text-ink-500">
          {t("findings.noRecommendation")}
        </p>
      )}

      {detailHref ? (
        <div className="mt-4">
          <Button asChild variant="outline" size="sm">
            <Link to={detailHref}>
              {t("findings.page.viewEvidence")}
              <ChevronRight aria-hidden="true" />
            </Link>
          </Button>
        </div>
      ) : null}
    </Card>
  );
}
