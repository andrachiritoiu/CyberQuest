import { ArrowLeft, Moon, ShieldCheck, Sun } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { usePreferences } from "../../contexts/PreferencesContext";
import { useTranslation } from "../../hooks/useTranslation";
import { SkipLink } from "../common/SkipLink";
import { Button } from "../ui/button";

interface SeniorShellProps {
  title: string;
  subtitle?: string;
  backTo?: string;
  backLabel?: string;
  children: ReactNode;
}

export function SeniorShell({
  title,
  subtitle,
  backTo,
  backLabel,
  children,
}: SeniorShellProps) {
  const { t, language } = useTranslation();
  const location = useLocation();
  const mainRef = useRef<HTMLElement>(null);
  const { theme, setTheme, setLanguage } = usePreferences();
  const showHomeBack = location.pathname !== "/senior";

  useEffect(() => {
    // Child pages may focus a more specific heading; only take over when the
    // route change left focus on the document body.
    const timer = window.setTimeout(() => {
      if (document.activeElement === document.body) {
        mainRef.current?.focus();
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [location.pathname]);
  const nextTheme = theme === "light" ? "dark" : "light";
  const themeLabel = t(
    nextTheme === "dark" ? "theme.switchToDark" : "theme.switchToLight",
  );
  const ThemeIcon = theme === "light" ? Moon : Sun;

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
                {title}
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
        ref={mainRef}
        id="main-content"
        tabIndex={-1}
        className="mx-auto max-w-5xl space-y-6 px-5 py-8 outline-none sm:px-8"
      >
        <nav aria-label={t("nav.aria")} className="flex flex-wrap gap-3">
          {showHomeBack ? (
            <Button
              asChild
              variant="outline"
              size="lg"
              className="min-h-12 text-base"
            >
              <Link to={backTo ?? "/senior"}>
                <ArrowLeft className="h-5 w-5" aria-hidden="true" />
                {backLabel ?? t("senior.page.backHome")}
              </Link>
            </Button>
          ) : null}
          <Button
            asChild
            variant="ghost"
            size="lg"
            className="min-h-12 text-base"
          >
            <Link to="/dashboard">{t("senior.backFamily")}</Link>
          </Button>
        </nav>

        {subtitle ? (
          <p className="max-w-3xl text-xl leading-relaxed text-ink-300">
            {subtitle}
          </p>
        ) : null}

        {children}
      </main>
    </div>
  );
}
