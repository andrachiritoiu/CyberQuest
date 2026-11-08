import { useRef, useState, type KeyboardEvent } from "react";
import {
  FileSearch,
  MailWarning,
  ServerOff,
  ShieldAlert,
} from "lucide-react";
import { Navigate } from "react-router-dom";
import { EmailAnalysisPanel } from "../components/analysis/EmailAnalysisPanel";
import { PageHeader } from "../components/common/PageHeader";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import { usePreferences } from "../contexts/PreferencesContext";
import { useTranslation } from "../hooks/useTranslation";
import type { TranslationKey } from "../i18n";

type AnalysisTab = "logs" | "email";

const TAB_LABEL_KEYS: Record<AnalysisTab, TranslationKey> = {
  logs: "logsEmail.tabs.logs",
  email: "logsEmail.tabs.email",
};

export function LogsEmailAnalysisPage() {
  const { mode } = usePreferences();
  const { t } = useTranslation();
  const [tab, setTab] = useState<AnalysisTab>("email");
  const tabRefs = useRef<Record<AnalysisTab, HTMLButtonElement | null>>({
    logs: null,
    email: null,
  });

  if (mode !== "enterprise") {
    return <Navigate to="/dashboard" replace />;
  }

  const tabs: AnalysisTab[] = ["logs", "email"];

  function selectTab(next: AnalysisTab, focus = false) {
    setTab(next);
    if (focus) {
      tabRefs.current[next]?.focus();
    }
  }

  function handleTabKey(
    event: KeyboardEvent<HTMLButtonElement>,
    current: AnalysisTab,
  ) {
    const index = tabs.indexOf(current);
    let next: AnalysisTab | null = null;
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      event.preventDefault();
      const direction = event.key === "ArrowRight" ? 1 : -1;
      next = tabs[(index + direction + tabs.length) % tabs.length];
    } else if (event.key === "Home") {
      event.preventDefault();
      next = tabs[0];
    } else if (event.key === "End") {
      event.preventDefault();
      next = tabs[tabs.length - 1];
    }
    if (next) {
      selectTab(next, true);
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={t("header.enterpriseSpace")}
        title={t("logsEmail.title")}
        description={t("logsEmail.subtitle")}
        icon={FileSearch}
        actions={
          <>
            <Badge variant="success">
              {t("logsEmail.badges.emailAvailable")}
            </Badge>
            <Badge variant="outline">
              {t("logsEmail.badges.logsUnavailable")}
            </Badge>
          </>
        }
      />

      <Card className="p-1.5">
        <div
          role="tablist"
          aria-label={t("logsEmail.tabs.aria")}
          className="flex flex-wrap gap-1"
        >
          {tabs.map((value) => {
            const selected = tab === value;
            const Icon = value === "logs" ? ServerOff : MailWarning;
            return (
              <button
                key={value}
                ref={(element) => {
                  tabRefs.current[value] = element;
                }}
                type="button"
                role="tab"
                id={`logs-email-tab-${value}`}
                aria-selected={selected}
                aria-controls={`logs-email-panel-${value}`}
                tabIndex={selected ? 0 : -1}
                onClick={() => selectTab(value)}
                onKeyDown={(event) => handleTabKey(event, value)}
                className={`focus-ring inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors sm:flex-none ${
                  selected
                    ? "bg-gradient-to-r from-aqua-400/15 to-violette-500/10 text-white ring-1 ring-inset ring-aqua-400/25"
                    : "text-ink-400 hover:bg-white/5 hover:text-ink-100"
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {t(TAB_LABEL_KEYS[value])}
              </button>
            );
          })}
        </div>
      </Card>

      <div
        role="tabpanel"
        id="logs-email-panel-logs"
        aria-labelledby="logs-email-tab-logs"
        hidden={tab !== "logs"}
      >
        <Card className="p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-amber-400/10 text-amber-300 ring-1 ring-inset ring-amber-400/20">
              <ServerOff className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base font-semibold tracking-tight text-white">
                {t("logsEmail.logs.title")}
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-ink-400">
                {t("logsEmail.logs.body")}
              </p>
            </div>
          </div>

          <div className="mt-4 rounded-2xl border border-dashed border-line/80 bg-night-800/30 p-4">
            <ul className="space-y-2.5">
              {[
                t("logsEmail.logs.point1"),
                t("logsEmail.logs.point2"),
                t("logsEmail.logs.point3"),
              ].map((point) => (
                <li
                  key={point}
                  className="flex items-start gap-2 text-sm leading-relaxed text-ink-300"
                >
                  <ShieldAlert
                    className="mt-0.5 h-4 w-4 shrink-0 text-amber-300"
                    aria-hidden="true"
                  />
                  {point}
                </li>
              ))}
            </ul>
          </div>

          <Button
            type="button"
            variant="outline"
            className="mt-4"
            onClick={() => selectTab("email", true)}
          >
            <MailWarning aria-hidden="true" />
            {t("logsEmail.logs.openEmail")}
          </Button>
        </Card>
      </div>

      <div
        role="tabpanel"
        id="logs-email-panel-email"
        aria-labelledby="logs-email-tab-email"
        hidden={tab !== "email"}
      >
        <EmailAnalysisPanel />
      </div>
    </div>
  );
}
