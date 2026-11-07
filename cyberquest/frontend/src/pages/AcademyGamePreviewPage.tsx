import {
  ArrowLeft,
  CheckCircle2,
  Lock,
  ShieldQuestion,
  Sparkles,
} from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { EmptyPanel } from "../components/common/EmptyPanel";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import { findAcademyGame } from "../config/academy";
import { useTranslation } from "../hooks/useTranslation";

export function AcademyGamePreviewPage() {
  const { gameId } = useParams<{ gameId: string }>();
  const game = findAcademyGame(gameId);
  const { t } = useTranslation();

  const backLink = (
    <Button asChild variant="ghost" size="sm">
      <Link to="/academy">
        <ArrowLeft aria-hidden="true" />
        {t("academy.preview.back")}
      </Link>
    </Button>
  );

  if (!game) {
    return (
      <div className="space-y-4">
        {backLink}
        <EmptyPanel
          icon={ShieldQuestion}
          title={t("academy.notFoundTitle")}
          body={t("academy.notFoundBody")}
        />
      </div>
    );
  }

  const Icon = game.icon;
  const learningPoints = [
    t("academy.preview.learnClues"),
    t("academy.preview.learnChoice"),
    t("academy.preview.learnFeedback"),
  ];

  return (
    <div className="space-y-5">
      {backLink}

      <Card className="cq-hero-card relative overflow-hidden p-6 sm:p-8">
        <span
          aria-hidden="true"
          className={`absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r ${game.accentClass}`}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-violette-500/10 blur-3xl"
        />

        <div className="relative flex flex-wrap items-start justify-between gap-6">
          <div className="flex min-w-0 items-start gap-4">
            <span
              className={`grid h-16 w-16 shrink-0 place-items-center rounded-3xl ring-1 ring-inset ${game.iconClass}`}
            >
              <Icon className="h-8 w-8" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="outline">
                  {t("academy.comingSoon")}
                </Badge>
                <Badge variant="outline">
                  {t("academy.missionXP", { xp: game.xp })}
                </Badge>
              </div>
              <h2 className="mt-3 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                {t(game.titleKey)}
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-400">
                {t(game.descriptionKey)}
              </p>
            </div>
          </div>
        </div>

        <div className="relative mt-6 flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="lg"
            disabled
            className="opacity-60"
          >
            <Lock aria-hidden="true" />
            {t("academy.preview.startDisabled")}
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link to="/academy">{t("academy.preview.back")}</Link>
          </Button>
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5 sm:p-6">
          <h2 className="flex items-center gap-2 text-base font-semibold text-white">
            <Sparkles className="h-4 w-4 text-violette-300" aria-hidden="true" />
            {t("academy.preview.learnTitle")}
          </h2>
          <ul className="mt-4 space-y-3">
            {learningPoints.map((point) => (
              <li
                key={point}
                className="flex items-start gap-2.5 text-sm leading-relaxed text-ink-300"
              >
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-mint-400"
                  aria-hidden="true"
                />
                {point}
              </li>
            ))}
          </ul>
        </Card>

        <Card className="flex flex-col p-5 sm:p-6">
          <h2 className="text-base font-semibold text-white">
            {t("academy.preview.comingSoonTitle")}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-400">
            {t("academy.preview.comingSoonBody")}
          </p>
          <div className="mt-auto pt-5">
            <Button asChild variant="secondary">
              <Link to="/dashboard">
                <ArrowLeft aria-hidden="true" />
                {t("academy.backToFamily")}
              </Link>
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}
