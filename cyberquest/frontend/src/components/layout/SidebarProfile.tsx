import { useState } from "react";
import {
  ChevronUp,
  LogOut,
  Moon,
  Pencil,
  UserRound,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../auth/AuthContext";
import { usePreferences } from "../../contexts/PreferencesContext";
import { useTranslation } from "../../hooks/useTranslation";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../ui/dropdown-menu";

function initials(name: string): string {
  return name.trim().slice(0, 2).toUpperCase() || "CQ";
}

export function SidebarProfile({ onNavigate }: { onNavigate?: () => void }) {
  const auth = useAuth();
  const { theme, setTheme } = usePreferences();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!auth.user) {
    return null;
  }

  const accountType = t(
    auth.user.account_type === "enterprise"
      ? "mode.enterprise"
      : "mode.family",
  );

  function go(path: string) {
    onNavigate?.();
    navigate(path);
  }

  async function logout() {
    setBusy(true);
    setError(null);
    try {
      await auth.logout();
      onNavigate?.();
    } catch {
      setError(t("account.logoutError"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="border-t border-line/60 p-3">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label={`${t("account.menu")}: ${auth.user.username}`}
            className="focus-ring flex w-full items-center gap-2.5 rounded-xl border border-line/70 bg-night-800/50 p-2.5 text-left transition-colors hover:border-aqua-400/35 hover:bg-night-700/50"
          >
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-aqua-400/20 to-violette-500/15 text-[11px] font-semibold text-aqua-200 ring-1 ring-inset ring-aqua-400/25">
              {initials(auth.user.username)}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold text-ink-100">
                {auth.user.username}
              </span>
              <span className="block truncate text-[10px] uppercase tracking-[0.1em] text-ink-500">
                {accountType}
              </span>
            </span>
            <ChevronUp
              className="h-4 w-4 shrink-0 text-ink-500"
              aria-hidden="true"
            />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent side="top" align="start" className="w-60">
          <DropdownMenuLabel className="truncate">
            {auth.user.email}
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => go("/settings")}>
            <UserRound aria-hidden="true" />
            {t("account.myAccount")}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => go("/settings#profile")}>
            <Pencil aria-hidden="true" />
            {t("account.editProfile")}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuCheckboxItem
            checked={theme === "dark"}
            onCheckedChange={(checked) =>
              setTheme(checked ? "dark" : "light")
            }
          >
            <Moon aria-hidden="true" />
            {t("account.darkMode")}
          </DropdownMenuCheckboxItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            disabled={busy}
            onSelect={(event) => {
              event.preventDefault();
              void logout();
            }}
            className="text-berry-400 focus:text-berry-300"
          >
            <LogOut aria-hidden="true" />
            {t("account.logout")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {error ? (
        <p role="alert" className="mt-2 text-xs text-berry-400">
          {error}
        </p>
      ) : null}
    </div>
  );
}
