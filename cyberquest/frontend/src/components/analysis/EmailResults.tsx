import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  AtSign,
  FileWarning,
  Info,
  Link2,
  Paperclip,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import type { TranslationKey } from "../../i18n";
import { useTranslation } from "../../hooks/useTranslation";
import type { IndicatorThreshold } from "../../lib/indicatorThreshold";
import {
  countAtOrAboveThreshold,
  isAtOrAboveThreshold,
} from "../../lib/indicatorThreshold";
import { formatFileSize, localizeText } from "../../lib/format";
import type { EmlAnalysis } from "../../services/emlService";
import { Badge, type BadgeVariant } from "../ui/badge";
import { Card } from "../ui/card";

const STRENGTH_KEYS: Record<string, TranslationKey> = {
  high: "logsEmail.email.strength.high",
  medium: "logsEmail.email.strength.medium",
  low: "logsEmail.email.strength.low",
};

const STRENGTH_VARIANTS: Record<string, BadgeVariant> = {
  high: "warning",
  medium: "violet",
  low: "outline",
};

const HEAD_CLASS =
  "text-[9px] font-semibold uppercase tracking-[0.12em] text-ink-500";

interface EmailResultsProps {
  analysis: EmlAnalysis;
  threshold: IndicatorThreshold;
  fileName: string;
  fileSize: number;
}

export function EmailResults({
  analysis,
  threshold,
  fileName,
  fileSize,
}: EmailResultsProps) {
  const { t, language } = useTranslation();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [strength, setStrength] = useState("");
  const [query, setQuery] = useState("");

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  const strengths = useMemo(() => {
    const present = new Set(
      analysis.clues
        .map((clue) => clue.strength.trim().toLowerCase())
        .filter(Boolean),
    );
    return [...present].sort((a, b) => {
      const order = ["high", "medium", "low"];
      const aIndex = order.indexOf(a);
      const bIndex = order.indexOf(b);
      return (
        (aIndex === -1 ? 99 : aIndex) - (bIndex === -1 ? 99 : bIndex) ||
        a.localeCompare(b)
      );
    });
  }, [analysis.clues]);

  const visibleClues = useMemo(() => {
    const text = query.trim().toLowerCase();
    return analysis.clues.filter((clue) => {
      if (strength && clue.strength.trim().toLowerCase() !== strength) {
        return false;
      }
      if (!text) {
        return true;
      }
      return [
        clue.code,
        clue.evidence,
        clue.explanation.en,
        clue.explanation.ro,
      ]
        .join(" ")
        .toLowerCase()
        .includes(text);
    });
  }, [analysis.clues, strength, query]);

  const thresholdCount = countAtOrAboveThreshold(analysis.clues, threshold);

  function strengthLabel(value: string): string {
    const key = STRENGTH_KEYS[value.trim().toLowerCase()];
    return key ? t(key) : value || t("common.notProvided");
  }

  const headerFields: {
    labelKey: TranslationKey;
    value: string | number | null;
  }[] = [
    { labelKey: "logsEmail.email.from", value: analysis.headers.from },
    {
      labelKey: "logsEmail.email.replyTo",
      value: analysis.headers.replyTo,
    },
    {
      labelKey: "logsEmail.email.returnPath",
      value: analysis.headers.returnPath,
    },
    { labelKey: "logsEmail.email.subject", value: analysis.headers.subject },
    { labelKey: "logsEmail.email.date", value: analysis.headers.date },
    {
      labelKey: "logsEmail.email.receivedHops",
      value: analysis.headers.receivedHops,
    },
  ];

  return (
    <div className="space-y-4">
      <div
        role="note"
        className="flex items-start gap-3 rounded-2xl border border-amber-400/30 bg-amber-400/[0.07] px-4 py-3.5"
      >
        <AlertTriangle
          className="mt-0.5 h-5 w-5 shrink-0 text-amber-300"
          aria-hidden="true"
        />
        <div>
          <p className="text-sm font-semibold text-white">
            {t("logsEmail.email.disclaimerTitle")}
          </p>
          <p className="mt-0.5 text-sm leading-relaxed text-ink-200">
            {t("logsEmail.email.disclaimerBody")}
          </p>
        </div>
      </div>

      {analysis.partial ? (
        <div
          role="alert"
          className="rounded-2xl border border-berry-400/30 bg-berry-400/[0.07] p-4"
        >
          <p className="flex items-center gap-2 text-sm font-semibold text-white">
            <FileWarning className="h-4 w-4 text-berry-400" aria-hidden="true" />
            {t("logsEmail.email.partialTitle")}
          </p>
          <p className="mt-1 text-sm leading-relaxed text-ink-300">
            {t("logsEmail.email.partialBody")}
          </p>
        </div>
      ) : null}

      <Card className="p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="cq-eyebrow">
              {t("logsEmail.email.resultsKicker")}
            </p>
            <h2
              ref={headingRef}
              tabIndex={-1}
              className="mt-1 text-xl font-semibold tracking-tight text-white outline-none"
            >
              {t("logsEmail.email.resultsTitle")}
            </h2>
            <p className="mt-1 text-sm text-ink-400">
              {t("logsEmail.email.resultsSummary", {
                count: analysis.clues.length,
              })}
            </p>
          </div>
          <div className="text-right">
            <p className="max-w-56 truncate font-mono text-xs text-ink-300">
              {fileName}
            </p>
            <p className="text-[10px] text-ink-500">
              {formatFileSize(fileSize, language)}
            </p>
          </div>
        </div>

        <p
          role="status"
          aria-live="polite"
          className="mt-3 rounded-xl border border-line/60 bg-night-800/40 px-3 py-2 text-xs text-ink-300"
        >
          {thresholdCount > 0
            ? t("logsEmail.email.thresholdStatus", {
                count: thresholdCount,
                threshold: strengthLabel(threshold),
              })
            : t("logsEmail.email.thresholdNone", {
                threshold: strengthLabel(threshold),
              })}
        </p>
      </Card>

      <Card className="p-5 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold tracking-tight text-white">
              {t("logsEmail.email.cluesTitle")}
            </h3>
            <p className="mt-1 text-sm text-ink-400">
              {t("logsEmail.email.cluesSubtitle")}
            </p>
          </div>
          <span className="rounded-full border border-line/70 bg-night-800/50 px-2.5 py-1 font-mono text-[10px] text-ink-400">
            {t("logsEmail.email.resultsCount", {
              count: visibleClues.length,
              total: analysis.clues.length,
            })}
          </span>
        </div>

        {analysis.clues.length > 0 ? (
          <div className="mt-3 grid gap-2.5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
            <div>
              <label
                htmlFor="eml-strength"
                className={`mb-1 block ${HEAD_CLASS}`}
              >
                {t("logsEmail.email.filterStrength")}
              </label>
              <select
                id="eml-strength"
                value={strength}
                onChange={(event) => setStrength(event.target.value)}
                className="focus-ring h-10 w-full rounded-xl border border-line/80 bg-night-850/80 px-3 text-sm text-ink-100"
              >
                <option value="">{t("logsEmail.email.allStrengths")}</option>
                {strengths.map((value) => (
                  <option key={value} value={value}>
                    {strengthLabel(value)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="eml-search"
                className={`mb-1 block ${HEAD_CLASS}`}
              >
                {t("logsEmail.email.filterSearch")}
              </label>
              <input
                id="eml-search"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t("logsEmail.email.searchPlaceholder")}
                className="focus-ring h-10 w-full rounded-xl border border-line/80 bg-night-850/80 px-3 text-sm text-ink-100 placeholder:text-ink-500"
              />
            </div>
          </div>
        ) : null}

        {analysis.clues.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-line/80 bg-night-800/30 p-4">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/5 text-ink-300 ring-1 ring-inset ring-line/80">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <p className="mt-3 text-sm font-semibold text-white">
              {t("logsEmail.email.noCluesTitle")}
            </p>
            <p className="mt-1 text-sm leading-relaxed text-ink-300">
              {t("logsEmail.email.noCluesBody")}
            </p>
          </div>
        ) : visibleClues.length === 0 ? (
          <p role="status" className="mt-4 text-sm text-ink-400">
            {t("logsEmail.email.noMatches")}
          </p>
        ) : (
          <ul className="mt-4 space-y-2.5">
            {visibleClues.map((clue, index) => {
              const aboveThreshold = isAtOrAboveThreshold(
                clue.strength,
                threshold,
              );
              const normalizedStrength = clue.strength.trim().toLowerCase();
              return (
                <li
                  key={`${clue.code}-${clue.evidence}-${index}`}
                  className={`rounded-2xl border bg-night-800/40 p-4 ${
                    aboveThreshold
                      ? "border-amber-400/45 border-l-4 border-l-amber-400/80"
                      : "border-line/60"
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      variant={
                        STRENGTH_VARIANTS[normalizedStrength] ?? "outline"
                      }
                    >
                      {strengthLabel(clue.strength)}
                    </Badge>
                    <span className="font-mono text-[11px] text-ink-300">
                      {clue.code}
                    </span>
                    {aboveThreshold ? (
                      <span className="text-[10px] font-medium text-amber-300">
                        {t("logsEmail.email.aboveThreshold")}
                      </span>
                    ) : null}
                  </div>
                  {clue.evidence ? (
                    <pre className="mt-2 whitespace-pre-wrap break-words rounded-lg border border-line/60 bg-night-850/70 p-2.5 font-mono text-[11px] leading-relaxed text-ink-200">
                      {clue.evidence}
                    </pre>
                  ) : null}
                  <p className="mt-2 text-sm leading-relaxed text-ink-300">
                    {localizeText(clue.explanation, language) ||
                      t("common.notProvided")}
                  </p>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <h3 className="flex items-center gap-2 text-base font-semibold tracking-tight text-white">
            <AtSign className="h-4 w-4 text-aqua-300" aria-hidden="true" />
            {t("logsEmail.email.headersTitle")}
          </h3>
          <dl className="mt-3 grid gap-2 sm:grid-cols-2">
            {headerFields.map(({ labelKey, value }) => (
              <div
                key={labelKey}
                className="min-w-0 rounded-xl border border-line/60 bg-night-800/40 p-2.5"
              >
                <dt className={HEAD_CLASS}>{t(labelKey)}</dt>
                <dd className="mt-1 break-words font-mono text-[11px] text-ink-200">
                  {value === null || value === ""
                    ? t("common.notProvided")
                    : value}
                </dd>
              </div>
            ))}
          </dl>
        </Card>

        <Card className="p-5">
          <h3 className="flex items-center gap-2 text-base font-semibold tracking-tight text-white">
            <ShieldAlert className="h-4 w-4 text-aqua-300" aria-hidden="true" />
            {t("logsEmail.email.authTitle")}
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-ink-500">
            {t("logsEmail.email.authNote")}
          </p>
          <dl className="mt-3 grid gap-2 sm:grid-cols-3">
            {(
              [
                ["SPF", analysis.authentication.spf],
                ["DKIM", analysis.authentication.dkim],
                ["DMARC", analysis.authentication.dmarc],
              ] as const
            ).map(([label, value]) => (
              <div
                key={label}
                className="rounded-xl border border-line/60 bg-night-800/40 p-2.5"
              >
                <dt className={HEAD_CLASS}>{label}</dt>
                <dd className="mt-1 break-words font-mono text-[11px] text-ink-200">
                  {value || t("common.notProvided")}
                </dd>
              </div>
            ))}
          </dl>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <h3 className="flex items-center gap-2 text-base font-semibold tracking-tight text-white">
            <Link2 className="h-4 w-4 text-aqua-300" aria-hidden="true" />
            {t("logsEmail.email.linksTitle")}
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-ink-500">
            {t("logsEmail.email.linksNote")}
          </p>
          {analysis.links.length === 0 ? (
            <p className="mt-3 text-sm text-ink-400">
              {t("logsEmail.email.noLinks")}
            </p>
          ) : (
            <ul className="mt-3 space-y-2">
              {analysis.links.map((link, index) => (
                <li
                  key={`${link.targetDomainDefanged}-${index}`}
                  className="rounded-xl border border-line/60 bg-night-800/40 p-2.5"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="break-all font-mono text-[11px] text-ink-200">
                      {link.targetDomainDefanged}
                    </span>
                    {link.mismatch ? (
                      <Badge variant="warning">
                        {t("logsEmail.email.mismatch")}
                      </Badge>
                    ) : null}
                  </div>
                  <p className="mt-1 truncate font-mono text-[10px] text-ink-500">
                    {t("logsEmail.email.displayDomain")}:{" "}
                    {link.displayDomain || t("common.notProvided")}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="p-5">
          <h3 className="flex items-center gap-2 text-base font-semibold tracking-tight text-white">
            <Paperclip className="h-4 w-4 text-aqua-300" aria-hidden="true" />
            {t("logsEmail.email.attachmentsTitle")}
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-ink-500">
            {t("logsEmail.email.attachmentsNote")}
          </p>
          {analysis.attachments.length === 0 ? (
            <p className="mt-3 text-sm text-ink-400">
              {t("logsEmail.email.noAttachments")}
            </p>
          ) : (
            <ul className="mt-3 space-y-2">
              {analysis.attachments.map((attachment, index) => (
                <li
                  key={`${attachment.filenameSanitized}-${index}`}
                  className="rounded-xl border border-line/60 bg-night-800/40 p-2.5"
                >
                  <p className="break-all font-mono text-[11px] text-ink-200">
                    {attachment.filenameSanitized ||
                      t("common.notProvided")}
                  </p>
                  <p className="mt-1 text-[10px] text-ink-500">
                    {attachment.declaredType || t("common.notProvided")}
                    {typeof attachment.size === "number"
                      ? ` · ${formatFileSize(attachment.size, language)}`
                      : ""}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card className="p-5">
        <h3 className="flex items-center gap-2 text-base font-semibold tracking-tight text-white">
          <Info className="h-4 w-4 text-aqua-300" aria-hidden="true" />
          {t("logsEmail.email.limitationsTitle")}
        </h3>
        {analysis.limitations.length === 0 ? (
          <p className="mt-2 text-sm text-ink-400">
            {t("logsEmail.email.limitationsUnavailable")}
          </p>
        ) : (
          <ul className="mt-3 space-y-2">
            {analysis.limitations.map((limitation, index) => (
              <li
                key={`${limitation.en}-${index}`}
                className="flex items-start gap-2 text-sm leading-relaxed text-ink-300"
              >
                <Info
                  className="mt-0.5 h-4 w-4 shrink-0 text-ink-500"
                  aria-hidden="true"
                />
                {localizeText(limitation, language)}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
