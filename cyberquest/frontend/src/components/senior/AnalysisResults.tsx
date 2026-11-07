import {
  AlertTriangle,
  Clock,
  Gift,
  KeyRound,
  Link2,
  ShieldAlert,
  ShieldQuestion,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import type { RefObject } from "react";
import { useTranslation } from "../../hooks/useTranslation";
import type {
  CautionLevel,
  PhishingAnalysis,
  PhishingCategory,
} from "../../lib/phishing/types";
import { Card } from "../ui/card";
import { SafetyRecommendations } from "./SafetyRecommendations";

const CATEGORY_ICONS: Record<PhishingCategory, LucideIcon> = {
  urgency: Clock,
  sensitiveInfo: KeyRound,
  links: Link2,
  financial: Wallet,
  reward: Gift,
};

const LEVEL_PRESENTATION: Record<
  CautionLevel,
  { icon: LucideIcon; iconClass: string; borderClass: string }
> = {
  several: {
    icon: ShieldAlert,
    iconClass: "bg-berry-400/10 text-berry-400 ring-berry-400/25",
    borderClass: "border-berry-400/40",
  },
  some: {
    icon: AlertTriangle,
    iconClass: "bg-amber-400/10 text-amber-300 ring-amber-400/25",
    borderClass: "border-amber-400/40",
  },
  none: {
    icon: ShieldQuestion,
    iconClass: "bg-aqua-400/10 text-aqua-300 ring-aqua-400/25",
    borderClass: "border-aqua-400/30",
  },
};

const LEVEL_LABEL_KEYS: Record<CautionLevel, string> = {
  several: "phishingCheck.assessment.several",
  some: "phishingCheck.assessment.some",
  none: "phishingCheck.assessment.none",
};

interface AnalysisResultsProps {
  analysis: PhishingAnalysis;
  headingRef: RefObject<HTMLHeadingElement | null>;
}

export function AnalysisResults({
  analysis,
  headingRef,
}: AnalysisResultsProps) {
  const { t } = useTranslation();
  const presentation = LEVEL_PRESENTATION[analysis.level];
  const LevelIcon = presentation.icon;

  return (
    <Card className={`cq-pop p-6 sm:p-7 ${presentation.borderClass}`}>
      <h2
        ref={headingRef}
        tabIndex={-1}
        className="text-2xl font-semibold tracking-tight text-white outline-none sm:text-3xl"
      >
        {t("phishingCheck.resultsHeading")}
      </h2>

      <div className="mt-4 flex items-start gap-4">
        <span
          className={`grid h-14 w-14 shrink-0 place-items-center rounded-2xl ring-1 ring-inset ${presentation.iconClass}`}
        >
          <LevelIcon className="h-7 w-7" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-2xl font-semibold leading-snug text-white">
            {t(
              LEVEL_LABEL_KEYS[analysis.level] as
                | "phishingCheck.assessment.several"
                | "phishingCheck.assessment.some"
                | "phishingCheck.assessment.none",
            )}
          </p>
          <p className="mt-1 text-lg text-ink-300">
            {t("phishingCheck.count", { count: analysis.warningCount })}
          </p>
        </div>
      </div>

      <p className="mt-4 rounded-xl border border-line/60 bg-night-800/40 p-4 text-base leading-relaxed text-ink-300">
        {t("phishingCheck.disclaimer")}
      </p>

      {analysis.truncated ? (
        <p className="mt-3 text-base text-amber-300">
          {t("phishingCheck.truncated")}
        </p>
      ) : null}

      <h3 className="mt-6 text-xl font-semibold text-white">
        {t("phishingCheck.findingsTitle")}
      </h3>

      {analysis.findings.length === 0 ? (
        <p className="mt-2 text-lg leading-relaxed text-ink-300">
          {t("phishingCheck.findingsEmpty")}
        </p>
      ) : (
        <ul className="mt-3 space-y-3">
          {analysis.findings.map((finding) => {
            const Icon = CATEGORY_ICONS[finding.category];
            return (
              <li
                key={finding.ruleId}
                className="rounded-2xl border border-line/60 bg-night-800/40 p-4"
              >
                <div className="flex items-start gap-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/5 text-ink-300 ring-1 ring-inset ring-line/70">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-lg font-semibold text-white">
                      {t(finding.titleKey)}
                    </p>
                    <p className="mt-1 text-base leading-relaxed text-ink-300">
                      {t(finding.explanationKey)}
                    </p>

                    {finding.evidence.length > 0 ? (
                      <div className="mt-3">
                        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-500">
                          {t("phishingCheck.evidenceLabel")}
                        </p>
                        <ul className="mt-1 space-y-1">
                          {finding.evidence.map((item) => (
                            <li
                              key={item}
                              className="break-all font-mono text-sm text-ink-200"
                            >
                              {item}
                            </li>
                          ))}
                        </ul>
                        {finding.category === "links" ? (
                          <p className="mt-2 text-sm text-ink-400">
                            {t("phishingCheck.linkNotOpened")}
                          </p>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <div className="mt-6 border-t border-line/60 pt-5">
        <SafetyRecommendations analysis={analysis} />
      </div>
    </Card>
  );
}
