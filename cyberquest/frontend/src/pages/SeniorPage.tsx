import {
  Accessibility,
  ArrowLeft,
  ChevronRight,
  Gamepad2,
  Lightbulb,
  MessageCircleWarning,
  Moon,
  ShieldCheck,
  Sun,
} from "lucide-react";
import { Link } from "react-router-dom";
import { SkipLink } from "../components/common/SkipLink";
import { Card } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import { usePreferences } from "../contexts/PreferencesContext";
import { useSelectedScan } from "../hooks/useSelectedScan";
import { useTranslation } from "../hooks/useTranslation";
import { getSecurityStatusLabel } from "../lib/labels";
import { selectFirstAction } from "../lib/priority";

export function SeniorPage() {
  const { t, language } = useTranslation();
  const { theme, setTheme, setLanguage } = usePreferences();
  const { scan, isLoading, error, noScans, retry } = useSelectedScan(null);

  const isCompleted = scan?.status === "completed";
  const status = isCompleted ? (scan?.score?.status ?? null) : null;
  const statusLabel = status
    ? getSecurityStatusLabel(status, language)
    : null;
  const scoreValue =
    isCompleted && typeof scan?.score?.value === "number"
      ? scan.score.value
      : null;
  const friendlyStatus =
    status === "secure"
      ? t("senior.network.statusSecure")
      : status === "attention"
        ? t("senior.network.statusAttention")
        : status === "critical"
          ? t("senior.network.statusCritical")
          : t("senior.network.statusUnknown");

  const firstAction =
    scan?.status === "completed"
      ? selectFirstAction(scan, language, "family")
      : null;
  const actionText =
    scan?.status === "completed"
      ? (firstAction?.recommendation ?? t("senior.action.none"))
      : t("senior.action.error");

  const scanQuery = scan?.scan_id
    ? `?scan_id=${encodeURIComponent(scan.scan_id)}`
    : "";
  const nextTheme = theme === "light" ? "dark" : "light";
  const themeLabel = t(
    nextTheme === "dark" ? "theme.switchToDark" : "theme.switchToLight",
  );
  const ThemeIcon = theme === "light" ? Moon : Sun;

  const tips = [
    t("senior.tips.1"),
    t("senior.tips.2"),
    t("senior.tips.3"),
  ];

  return (
    <div className="senior-scope min-h-screen bg-night-950">
      <SkipLink />
      <div aria-hidden="true" className="app-shell-bg" />

      <header className="border-b border-line/60 bg-night-950/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-5 py-5 sm:px-8">
          <div className="flex items-center gap-3">
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-aqua-400 to-violette-500 text-night-950 shadow-lg">
              <ShieldCheck className="h-7 w-7" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.18em] text-ink-500">
                CyberQuest
              </p>
              <h1 className="text-2xl font-bold tracking-tight text-white">
                {t("senior.brandEyebrow")}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="lg"
              onClick={() => setTheme(nextTheme)}
              aria-label={themeLabel}
              title={themeLabel}
              className="min-h-12 text-base"
            >
              <ThemeIcon className="h-5 w-5" aria-hidden="true" />
              {t(nextTheme === "dark" ? "theme.dark" : "theme.light")}
            </Button>
            <div
              role="group"
              aria-label={t("header.language")}
              className="inline-flex items-center rounded-2xl border border-line/80 bg-night-800/60 p-1"
            >
              {(["ro", "en"] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setLanguage(option)}
                  aria-pressed={language === option}
                  aria-label={t(option === "ro" ? "lang.ro" : "lang.en")}
                  className={`focus-ring min-h-11 min-w-14 rounded-xl px-3 text-base font-semibold uppercase transition-colors ${
                    language === option
                      ? "bg-primary text-primary-foreground"
                      : "text-ink-300 hover:bg-white/5 hover:text-ink-100"
                  }`}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>
        </div>
      </header>

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto max-w-5xl space-y-6 px-5 py-8 sm:px-8"
      >
        <nav aria-label={t("nav.aria")} className="flex flex-wrap gap-3">
          <Button
            asChild
            variant="outline"
            size="lg"
            className="min-h-12 text-base"
          >
            <Link to="/dashboard">
              <ArrowLeft className="h-5 w-5" aria-hidden="true" />
              {t("senior.backFamily")}
            </Link>
          </Button>
          <Button
            asChild
            variant="ghost"
            size="lg"
            className="min-h-12 text-base"
          >
            <Link to="/academy">
              <Gamepad2 className="h-5 w-5" aria-hidden="true" />
              {t("senior.openAcademy")}
            </Link>
          </Button>
        </nav>

        <section>
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-aqua-400/10 text-aqua-300 ring-1 ring-inset ring-aqua-400/20">
              <Accessibility className="h-5 w-5" aria-hidden="true" />
            </span>
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-ink-500">
              {t("senior.brandEyebrow")}
            </p>
          </div>
          <h2 className="mt-4 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            {t("senior.welcomeTitle")}
          </h2>
          <p className="mt-2 max-w-2xl text-lg leading-relaxed text-ink-300">
            {t("senior.welcomeBody")}
          </p>
        </section>

        <Card className="p-6 sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-4">
              <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-violette-400/10 text-violette-300 ring-1 ring-inset ring-violette-400/20">
                <MessageCircleWarning
                  className="h-7 w-7"
                  aria-hidden="true"
                />
              </span>
              <div>
                <h2 className="text-2xl font-semibold tracking-tight text-white">
                  {t("senior.message.title")}
                </h2>
                <p className="mt-2 max-w-2xl text-lg leading-relaxed text-ink-300">
                  {t("senior.message.body")}
                </p>
              </div>
            </div>
            <Badge variant="outline" className="px-3 py-1.5 text-sm">
              {t("senior.message.comingSoon")}
            </Badge>
          </div>
          <p className="mt-4 rounded-xl border border-line/60 bg-night-800/40 p-4 text-base leading-relaxed text-ink-400">
            {t("senior.message.note")}
          </p>
        </Card>

        <Card className="p-6 sm:p-7">
          <div className="flex items-center gap-3">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-aqua-400/10 text-aqua-300 ring-1 ring-inset ring-aqua-400/20">
              <ShieldCheck className="h-6 w-6" aria-hidden="true" />
            </span>
            <h2 className="text-2xl font-semibold tracking-tight text-white">
              {t("senior.network.title")}
            </h2>
          </div>

          {isLoading ? (
            <p className="mt-4 text-lg text-ink-300">
              {t("senior.network.loading")}
            </p>
          ) : error ? (
            <div className="mt-4">
              <p className="text-lg text-ink-300">
                {t("senior.network.error")}
              </p>
              <Button
                type="button"
                size="lg"
                onClick={retry}
                className="mt-4 min-h-12 text-base"
              >
                {t("senior.network.retry")}
              </Button>
            </div>
          ) : noScans || !scan ? (
            <div className="mt-4">
              <p className="text-lg text-ink-300">
                {t("senior.network.noScan")}
              </p>
              <Button asChild size="lg" className="mt-4 min-h-12 text-base">
                <Link to="/scan">{t("senior.network.startScan")}</Link>
              </Button>
            </div>
          ) : scan.status === "running" ? (
            <p className="mt-4 text-lg text-ink-300">
              {t("senior.network.running")}
            </p>
          ) : scan.status === "failed" ? (
            <p className="mt-4 text-lg text-ink-300">
              {t("senior.network.failed")}
            </p>
          ) : (
            <div className="mt-5 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-6">
                {scoreValue !== null ? (
                  <div>
                    <p className="text-5xl font-bold tracking-tight text-white">
                      {scoreValue}
                      <span className="text-xl text-ink-500"> / 100</span>
                    </p>
                    <p className="mt-1 text-sm text-ink-500">
                      {t("senior.network.score")}
                    </p>
                  </div>
                ) : null}
                <div>
                  <p className="text-xl font-semibold text-white">
                    {statusLabel ?? t("senior.network.statusUnknown")}
                  </p>
                  <p className="mt-1 text-lg text-ink-300">
                    {friendlyStatus}
                  </p>
                  <p className="mt-1 text-base text-ink-400">
                    {t("senior.network.devices", {
                      count: scan.deviceSummary.total,
                    })}
                  </p>
                </div>
              </div>
              <Button asChild size="lg" className="min-h-12 text-base">
                <Link to={`/devices${scanQuery}`}>
                  {t("senior.network.viewDevices")}
                  <ChevronRight className="h-5 w-5" aria-hidden="true" />
                </Link>
              </Button>
            </div>
          )}
        </Card>

        <Card className="p-6 sm:p-7">
          <div className="flex items-center gap-3">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-amber-400/10 text-amber-300 ring-1 ring-inset ring-amber-400/20">
              <Lightbulb className="h-6 w-6" aria-hidden="true" />
            </span>
            <h2 className="text-2xl font-semibold tracking-tight text-white">
              {t("senior.tips.title")}
            </h2>
          </div>
          <ul className="mt-4 space-y-3">
            {tips.map((tip) => (
              <li
                key={tip}
                className="flex items-start gap-3 text-lg leading-relaxed text-ink-200"
              >
                <ShieldCheck
                  className="mt-1 h-5 w-5 shrink-0 text-mint-400"
                  aria-hidden="true"
                />
                {tip}
              </li>
            ))}
          </ul>
        </Card>

        <Card className="p-6 sm:p-7">
          <h2 className="text-2xl font-semibold tracking-tight text-white">
            {t("senior.action.title")}
          </h2>
          <p className="mt-3 text-xl leading-relaxed text-ink-200">
            {actionText}
          </p>
          <Button asChild size="lg" className="mt-5 min-h-12 text-base">
            <Link to="/dashboard">
              {t("senior.action.openDashboard")}
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </Link>
          </Button>
        </Card>
      </main>
    </div>
  );
}
