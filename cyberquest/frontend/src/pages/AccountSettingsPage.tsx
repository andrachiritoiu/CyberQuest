import { ShieldCheck, UserRound } from "lucide-react";
import { PageHeader } from "../components/common/PageHeader";
import { LanguageSwitcher } from "../components/common/LanguageSwitcher";
import { ThemeSwitcher } from "../components/common/ThemeSwitcher";
import { Badge } from "../components/ui/badge";
import { Card } from "../components/ui/card";
import { useAuth } from "../auth/AuthContext";
import { usePreferences } from "../contexts/PreferencesContext";
import { useTranslation } from "../hooks/useTranslation";

function initials(name: string): string {
  return name.trim().slice(0, 2).toUpperCase() || "CQ";
}

export function AccountSettingsPage() {
  const { user } = useAuth();
  const { mode } = usePreferences();
  const { t } = useTranslation();

  if (!user) {
    return null;
  }

  const accountType = t(
    user.account_type === "enterprise" ? "mode.enterprise" : "mode.family",
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t(mode === "family" ? "header.familySpace" : "header.enterpriseSpace")}
        title={t("account.title")}
        description={t("account.subtitle")}
        icon={UserRound}
        actions={<Badge variant="outline">{accountType}</Badge>}
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card id="profile" className="scroll-mt-24 p-6">
          <div className="flex items-center gap-4">
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-aqua-400/20 to-violette-500/15 text-lg font-semibold text-aqua-200 ring-1 ring-inset ring-aqua-400/25">
              {initials(user.username)}
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-lg font-semibold tracking-tight text-white">
                {user.username}
              </h2>
              <p className="truncate text-sm text-ink-400">{user.email}</p>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-2">
            <Badge variant="outline">{accountType}</Badge>
          </div>

          <dl className="mt-5 grid gap-2.5 sm:grid-cols-2">
            <div className="min-w-0 rounded-xl border border-line/60 bg-night-800/40 p-3">
              <dt className="text-[9px] font-semibold uppercase tracking-[0.12em] text-ink-500">
                {t("account.username")}
              </dt>
              <dd className="mt-1 break-words text-sm text-ink-100">
                {user.username}
              </dd>
            </div>
            <div className="min-w-0 rounded-xl border border-line/60 bg-night-800/40 p-3">
              <dt className="text-[9px] font-semibold uppercase tracking-[0.12em] text-ink-500">
                {t("account.email")}
              </dt>
              <dd className="mt-1 break-all text-sm text-ink-100">
                {user.email}
              </dd>
            </div>
          </dl>

          <p className="mt-4 rounded-xl border border-line/60 bg-night-800/40 p-3 text-xs leading-relaxed text-ink-400">
            {t("account.readOnlyNote")}
          </p>
        </Card>

        <Card className="p-6">
          <h2 className="text-lg font-semibold tracking-tight text-white">
            {t("account.preferencesTitle")}
          </h2>
          <p className="mt-1 text-sm text-ink-400">
            {t("account.preferencesBody")}
          </p>
          <div className="mt-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line/60 bg-night-800/40 p-3.5">
              <span className="text-sm text-ink-200">{t("account.theme")}</span>
              <ThemeSwitcher />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line/60 bg-night-800/40 p-3.5">
              <span className="text-sm text-ink-200">
                {t("account.language")}
              </span>
              <LanguageSwitcher />
            </div>
          </div>
          <p className="mt-4 text-xs leading-relaxed text-ink-500">
            {t("account.accountTypeNote")}
          </p>
        </Card>
      </div>

      <Card className="flex items-start gap-3 p-6">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-mint-400/10 text-mint-400 ring-1 ring-inset ring-mint-400/25">
          <ShieldCheck className="h-5 w-5" aria-hidden="true" />
        </span>
        <div>
          <h2 className="text-base font-semibold tracking-tight text-white">
            {t("account.securityTitle")}
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-ink-400">
            {t("account.securityBody")}
          </p>
        </div>
      </Card>
    </div>
  );
}
