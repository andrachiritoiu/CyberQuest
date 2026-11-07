import { useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import {
  Building2,
  ShieldCheck,
  Sparkles,
  Users,
  Settings,
  X,
} from "lucide-react";
import { getNavItems } from "../../config/navigation";
import { usePreferences } from "../../contexts/PreferencesContext";
import { useTranslation } from "../../hooks/useTranslation";
import { Button } from "../ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "../ui/sheet";

function Brand({ onNavigate }: { onNavigate?: () => void }) {
  const { t } = useTranslation();
  const { mode } = usePreferences();
  const ModeIcon = mode === "family" ? Users : Building2;

  return (
    <Link
      to="/dashboard"
      onClick={onNavigate}
      className="focus-ring mx-3 mt-4 flex items-center gap-3 rounded-2xl p-2.5 transition-colors hover:bg-white/5"
    >
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-aqua-400 via-aqua-500 to-violette-500 text-night-950 shadow-[0_14px_34px_-16px_color-mix(in_oklab,var(--color-aqua-400)_75%,transparent)] ring-1 ring-inset ring-white/20">
        <ShieldCheck className="h-5 w-5" strokeWidth={2.4} aria-hidden="true" />
      </span>
      <span className="min-w-0">
        <span className="flex items-center gap-2">
          <span className="truncate text-base font-semibold tracking-tight text-white">
            {t("app.name")}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full border border-line/70 bg-night-800/60 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-[0.1em] text-ink-400">
            <ModeIcon className="h-2.5 w-2.5" aria-hidden="true" />
            {t(mode === "family" ? "mode.family" : "mode.enterprise")}
          </span>
        </span>
        <span className="mt-1 block text-[11px] leading-snug text-ink-500">
          {t("app.tagline")}
        </span>
      </span>
    </Link>
  );
}

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const { t } = useTranslation();
  const { mode } = usePreferences();
  const items = getNavItems(mode);
  const location = useLocation();
  const [managementOpen, setManagementOpen] = useState(() => location.pathname.startsWith("/management"));

  return (
    <div className="cq-sidebar flex h-full flex-col">
      <Brand onNavigate={onNavigate} />

      <nav
        aria-label={t("nav.aria")}
        className="mt-5 flex-1 overflow-y-auto px-3 pb-4"
      >
        <div className="mb-2 flex items-center gap-3 px-3">
          <p className="cq-eyebrow">{t("nav.section")}</p>
          <span className="h-px flex-1 bg-line/60" aria-hidden="true" />
        </div>
        <ul className="space-y-1">
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.path}>
                {item.group === "management" && <button type="button" aria-expanded={managementOpen} onClick={() => setManagementOpen(open => !open)} className="focus-ring mb-2 mt-6 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold uppercase tracking-wide text-ink-400"><Settings className="h-4 w-4" aria-hidden="true" />{t("nav.management")}</button>}
                {(item.group !== "management" || managementOpen) && <NavLink
                  to={item.path}
                  onClick={onNavigate}
                  end={item.path === "/dashboard"}
                  className={({ isActive }) =>
                    `focus-ring group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-all ${
                      isActive
                        ? "bg-gradient-to-r from-aqua-400/15 via-aqua-400/[0.06] to-transparent text-white ring-1 ring-inset ring-aqua-400/20"
                        : "text-ink-300 hover:bg-white/5 hover:text-ink-100"
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span
                        aria-hidden="true"
                        className={`absolute inset-y-2 left-0 w-[3px] rounded-full bg-aqua-400 transition-opacity ${
                          isActive ? "opacity-100" : "opacity-0"
                        }`}
                      />
                      <span
                        className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg transition-colors ${
                          isActive
                            ? "bg-aqua-400/15 text-aqua-300"
                            : "text-ink-500 group-hover:text-ink-300"
                        }`}
                      >
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span className="flex-1 truncate">
                        {t(item.labelKey)}
                      </span>
                      {item.comingSoon ? (
                        <span className="rounded-full border border-line/80 bg-night-800/40 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-[0.1em] text-ink-500">
                          {t("nav.soon")}
                        </span>
                      ) : null}
                    </>
                  )}
                </NavLink>}
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="border-t border-line/60 p-3">
        <div className="rounded-2xl border border-line/70 bg-gradient-to-br from-aqua-400/10 via-night-800/40 to-violette-500/10 p-4">
          <div className="flex items-center gap-2">
            <span className="grid h-7 w-7 place-items-center rounded-lg bg-aqua-400/15 text-aqua-300">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <p className="text-xs font-semibold text-ink-100">
              {t("sidebar.demoTitle")}
            </p>
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-ink-500">
            {t("sidebar.demoBody")}
          </p>
          <div className="mt-3 flex items-center gap-1.5" aria-hidden="true">
            <span className="h-1.5 w-1.5 rounded-full bg-aqua-400 cq-live-dot" />
            <span className="h-1.5 w-1.5 rounded-full bg-violette-400" />
            <span className="h-1.5 w-1.5 rounded-full bg-mint-400" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function Sidebar() {
  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-72 border-r border-line/60 lg:block">
      <SidebarContent />
    </aside>
  );
}

interface MobileSidebarProps {
  open: boolean;
  onClose: () => void;
}

export function MobileSidebar({ open, onClose }: MobileSidebarProps) {
  const { t } = useTranslation();

  return (
    <Sheet
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) {
          onClose();
        }
      }}
    >
      <SheetContent
        side="left"
        showCloseButton={false}
        className="w-72 max-w-[85vw] border-line/60 bg-night-900 p-0"
      >
        <SheetHeader className="sr-only">
          <SheetTitle>{t("nav.aria")}</SheetTitle>
          <SheetDescription>{t("app.tagline")}</SheetDescription>
        </SheetHeader>
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-line/60 px-4">
          <span className="cq-eyebrow">{t("nav.section")}</span>
          <SheetClose asChild>
            <Button
              variant="ghost"
              size="icon"
              aria-label={t("common.close")}
            >
              <X className="size-4" aria-hidden="true" />
            </Button>
          </SheetClose>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">
          <SidebarContent onNavigate={onClose} />
        </div>
      </SheetContent>
    </Sheet>
  );
}
