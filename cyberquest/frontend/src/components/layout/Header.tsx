import { Building2, Menu, Users, LogOut } from "lucide-react";
import { useState } from "react";
import { useAuth } from "../../auth/AuthContext";
import { useLocation } from "react-router-dom";
import { getPageTitleKey } from "../../config/navigation";
import { usePreferences } from "../../contexts/PreferencesContext";
import { useTranslation } from "../../hooks/useTranslation";
import { LanguageSwitcher } from "../common/LanguageSwitcher";
import { ModeSwitcher } from "../common/ModeSwitcher";
import { ThemeSwitcher } from "../common/ThemeSwitcher";
import { NotificationBell } from "../notifications/NotificationBell";
import { Button } from "../ui/button";

export function Header({ onOpenSidebar }: { onOpenSidebar: () => void }) {
  const auth = useAuth();
  const [signingOut, setSigningOut] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);
  const { t } = useTranslation();
  const { mode } = usePreferences();
  const location = useLocation();
  const titleKey = getPageTitleKey(location.pathname);
  const ModeIcon = mode === "family" ? Users : Building2;

  return (
    <header className="sticky top-0 z-30 border-b border-line/60 bg-gradient-to-b from-night-950/95 via-night-950/85 to-night-950/70 shadow-[0_14px_34px_-28px_rgba(0,0,0,0.9)] backdrop-blur-xl">
      <div className="mx-auto flex w-full max-w-[1440px] flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3.5 sm:px-6 lg:px-8">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <Button
            variant="outline"
            size="icon"
            onClick={onOpenSidebar}
            aria-label={t("header.menu")}
            className="shrink-0 lg:hidden"
          >
            <Menu className="size-5" aria-hidden="true" />
          </Button>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-ink-500">
              <span>{t("app.name")}</span>
              <span
                aria-hidden="true"
                className="h-1 w-1 shrink-0 rounded-full bg-ink-500"
              />
              <span className="inline-flex min-w-0 items-center gap-1.5 truncate">
                <ModeIcon
                  className="h-3 w-3 shrink-0 text-aqua-300"
                  aria-hidden="true"
                />
                <span className="truncate">
                  {t(
                    mode === "family"
                      ? "header.familySpace"
                      : "header.enterpriseSpace",
                  )}
                </span>
              </span>
            </div>
            <h1 className="mt-0.5 truncate text-xl font-semibold tracking-tight text-white sm:text-[1.35rem]">
              {t(titleKey)}
            </h1>
          </div>
        </div>

        <div className="flex w-full flex-wrap items-center justify-end gap-2 sm:w-auto">
          <span className="max-w-28 truncate text-xs text-ink-300" title={auth.user?.email}>{auth.user?.username}</span>
          <Button variant="outline" size="sm" disabled={signingOut} aria-label={t("header.signOut")} onClick={async () => {
            setSigningOut(true); setLogoutError(null);
            try { await auth.logout(); }
            catch (error) { setLogoutError(error instanceof Error ? error.message : t("header.signOutError")); }
            finally { setSigningOut(false); }
          }}><LogOut className="size-4" /><span className="hidden sm:inline">{signingOut ? '…' : t("header.signOut")}</span></Button>
          <ModeSwitcher />
          <NotificationBell />
          <ThemeSwitcher />
          <LanguageSwitcher />
        </div>
        {logoutError && <p role="alert" className="w-full text-sm text-berry-400">{logoutError}</p>}
      </div>
    </header>
  );
}
