import {
  ArrowLeft,
  BadgeCheck,
  BookOpen,
  ChevronRight,
  Lock,
  ShieldCheck,
  Sparkles,
  Star,
  Trophy,
} from "lucide-react";
import { Link } from "react-router-dom";
import { CyberBot } from "../components/family/CyberBot";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import { ACADEMY_GAMES } from "../config/academy";
import { useTranslation } from "../hooks/useTranslation";

const ACHIEVEMENTS = [
  {
    labelKey: "academy.badge.firstSteps",
    icon: Trophy,
    surface: "bg-amber-400/15 text-amber-300 ring-amber-400/25",
  },
  {
    labelKey: "academy.badge.phishingPro",
    icon: BadgeCheck,
    surface: "bg-violette-400/15 text-violette-300 ring-violette-400/25",
  },
  {
    labelKey: "academy.badge.passwordMaster",
    icon: Star,
    surface: "bg-aqua-400/15 text-aqua-300 ring-aqua-400/25",
  },
  {
    labelKey: "academy.badge.safeExplorer",
    icon: ShieldCheck,
    surface: "bg-mint-400/15 text-mint-400 ring-mint-400/25",
  },
] as const;

export function KidsAcademyPage() {
  const { t } = useTranslation();

  return (
    <div className="space-y-6">
      <section className="academy-hero rounded-[2rem] border border-[rgba(255,255,255,0.16)] p-6 sm:p-8 lg:p-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-16 -top-20 h-64 w-64 rounded-full bg-[rgba(251,191,36,0.22)] blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 right-0 h-72 w-72 rounded-full bg-[rgba(34,211,238,0.2)] blur-3xl"
        />

        <div className="relative grid items-center gap-8 lg:grid-cols-[1.15fr_0.85fr]">
          <div>
            <span className="academy-glass inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-white">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              {t("academy.demoBadge")}
            </span>

            <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.2em] academy-soft">
              {t("academy.eyebrow")}
            </p>
            <h2 className="mt-1 text-3xl font-bold tracking-tight text-white sm:text-4xl">
              {t("academy.welcomeTitle")}
            </h2>
            <p className="mt-3 max-w-xl text-base leading-relaxed academy-soft">
              {t("academy.welcomeBody")}
            </p>

            <div className="mt-6 flex flex-wrap gap-2">
              <Button
                asChild
                size="lg"
                className="bg-[#ffffff] text-[#5b21b6] shadow-lg shadow-[rgba(24,10,60,0.35)] hover:bg-[#f4ecff]"
              >
                <a href="#mini-games">{t("academy.exploreGames")}</a>
              </Button>
              <Link
                to="/dashboard"
                className="focus-ring inline-flex min-h-11 items-center gap-2 rounded-xl border border-[rgba(255,255,255,0.3)] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[rgba(255,255,255,0.12)]"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                {t("academy.backToFamily")}
              </Link>
            </div>

            <div className="mt-6 max-w-md rounded-2xl academy-glass border p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-semibold text-white">
                <span>{t("academy.level", { level: 1 })}</span>
                <span>{t("academy.xp")}</span>
              </div>
              <div
                role="progressbar"
                aria-label={t("academy.progressLabel")}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={0}
                aria-valuetext={t("academy.xp")}
                className="mt-2 h-2.5 overflow-hidden rounded-full academy-track"
              >
                <div className="academy-xp-fill h-full w-0 rounded-full" />
              </div>
              <p className="mt-2 text-xs leading-relaxed academy-soft">
                {t("academy.demoProgressNote")}
              </p>
            </div>
          </div>

          <div className="relative flex items-center justify-center">
            <div
              aria-hidden="true"
              className="absolute h-48 w-48 rounded-full bg-[rgba(255,255,255,0.12)] blur-2xl sm:h-60 sm:w-60"
            />
            <CyberBot className="academy-float relative h-56 w-56 drop-shadow-2xl sm:h-64 sm:w-64" />
          </div>
        </div>
      </section>

      <Card className="flex items-start gap-4 p-5">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-violette-400/15 text-violette-300 ring-1 ring-inset ring-violette-400/25">
          <Sparkles className="h-5 w-5" aria-hidden="true" />
        </span>
        <div>
          <p className="cq-eyebrow">{t("academy.tipLabel")}</p>
          <p className="mt-1 text-sm font-medium leading-relaxed text-ink-200">
            {t("academy.tip")}
          </p>
        </div>
      </Card>

      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-white">
            {t("academy.missionsTitle")}
          </h2>
          <p className="mt-1 text-sm text-ink-400">
            {t("academy.missionsSubtitle")}
          </p>
        </div>
        <div className="grid gap-3 lg:grid-cols-3">
          {ACADEMY_GAMES.map((game, index) => (
            <Card key={game.id} className="flex items-center gap-3 p-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-violette-400/20 to-aqua-400/15 font-mono text-sm font-semibold text-violette-300 ring-1 ring-inset ring-violette-400/20">
                {String(index + 1).padStart(2, "0")}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-white">
                  {t(game.titleKey)}
                </p>
                <p className="text-xs text-ink-500">
                  {t("academy.mission", { number: index + 1 })}
                </p>
              </div>
              <Badge variant="outline" className="ml-auto text-[10px]">
                {t("academy.comingSoon")}
              </Badge>
            </Card>
          ))}
        </div>
      </section>

      <section id="mini-games" className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-white">
            {t("academy.gamesTitle")}
          </h2>
          <p className="mt-1 text-sm text-ink-400">
            {t("academy.gamesSubtitle")}
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {ACADEMY_GAMES.map((game) => {
            const Icon = game.icon;
            return (
              <Card
                key={game.id}
                interactive
                className="relative overflow-hidden"
              >
                <Link
                  to={`/academy/games/${game.id}`}
                  className="focus-ring group flex h-full flex-col rounded-2xl p-5"
                >
                  <span
                    aria-hidden="true"
                    className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${game.accentClass}`}
                  />
                  <span
                    className={`grid h-14 w-14 place-items-center rounded-2xl ring-1 ring-inset ${game.iconClass}`}
                  >
                    <Icon className="h-7 w-7" aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 text-lg font-semibold tracking-tight text-white">
                    {t(game.titleKey)}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-400">
                    {t(game.descriptionKey)}
                  </p>
                  <div className="mt-auto flex items-center justify-between gap-2 pt-5">
                    <Badge variant="outline" className="text-[10px]">
                      {t("academy.comingSoon")}
                    </Badge>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-violette-300 transition-colors group-hover:text-aqua-300">
                      {t("academy.preview")}
                      <ChevronRight
                        className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </span>
                  </div>
                </Link>
              </Card>
            );
          })}
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <Card className="p-5 sm:p-6">
          <h2 className="text-lg font-semibold tracking-tight text-white">
            {t("academy.achievementsTitle")}
          </h2>
          <p className="mt-1 text-sm text-ink-400">
            {t("academy.achievementsSubtitle")}
          </p>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {ACHIEVEMENTS.map(({ labelKey, icon: Icon, surface }) => (
              <div
                key={labelKey}
                className="rounded-2xl border border-line/60 bg-night-800/40 p-3 text-center"
              >
                <span
                  className={`mx-auto grid h-11 w-11 place-items-center rounded-2xl ring-1 ring-inset ${surface}`}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <p className="mt-2 text-xs font-semibold leading-snug text-ink-200">
                  {t(labelKey)}
                </p>
                <p className="mt-1 inline-flex items-center gap-1 text-[10px] text-ink-500">
                  <Lock className="h-3 w-3" aria-hidden="true" />
                  {t("academy.locked")}
                </p>
              </div>
            ))}
          </div>
        </Card>

        <Card className="flex flex-col p-5 sm:p-6">
          <h2 className="text-lg font-semibold tracking-tight text-white">
            {t("academy.completedTitle")}
          </h2>
          <div className="mt-4 flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-line/80 bg-night-800/30 px-4 py-8 text-center">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-aqua-400/10 text-aqua-300 ring-1 ring-inset ring-aqua-400/20">
              <BookOpen className="h-5 w-5" aria-hidden="true" />
            </span>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-ink-400">
              {t("academy.completedEmpty")}
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}
