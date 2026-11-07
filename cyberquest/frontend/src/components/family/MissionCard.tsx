import { CheckCircle2, ChevronRight, Gamepad2, MapPin } from "lucide-react";
import { Link } from "react-router-dom";
import { useTranslation } from "../../hooks/useTranslation";
import { getSeverityLabel } from "../../lib/labels";
import {
  findLearningZone,
  missionHref,
  type LearningMission,
} from "../../lib/missions";
import { severityTone, StatusBadge } from "../common/StatusBadge";
import { Badge } from "../ui/badge";
import { Card } from "../ui/card";

interface MissionCardProps {
  mission: LearningMission;
  completed: boolean;
}

export function MissionCard({ mission, completed }: MissionCardProps) {
  const { t, language } = useTranslation();
  const zone = mission.zoneId ? findLearningZone(mission.zoneId) : undefined;
  const zoneLabel = zone ? t(zone.titleKey) : t("mission.genericZone");

  return (
    <Card interactive className="relative h-full overflow-hidden p-4">
      <Link
        to={missionHref(mission.scanId, mission.finding)}
        className="focus-ring group flex h-full flex-col rounded-xl"
      >
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge
            tone={severityTone(mission.severity)}
            label={getSeverityLabel(mission.severity, language, "family")}
          />
          {completed ? (
            <StatusBadge tone="success" label={t("mission.completedBadge")} />
          ) : null}
        </div>

        <h3 className="mt-3 text-base font-semibold leading-snug text-white">
          {mission.title || t("mission.titleFallback")}
        </h3>

        <p className="mt-1.5 flex items-center gap-1.5 text-xs text-ink-400">
          <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate">
            {mission.device?.name ?? t("mission.cardNoDevice")}
          </span>
        </p>

        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-4">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="violet" className="text-[10px]">
              <Gamepad2 className="h-3 w-3" aria-hidden="true" />
              {zoneLabel}
            </Badge>
            {mission.xp > 0 ? (
              <Badge variant="outline" className="text-[10px]">
                {t("mission.cardXp", { xp: mission.xp })}
              </Badge>
            ) : (
              <Badge variant="outline" className="text-[10px]">
                {t("mission.cardPractice")}
              </Badge>
            )}
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-violette-300 transition-colors group-hover:text-aqua-300">
            {completed ? t("mission.cardReview") : t("mission.cardStart")}
            {completed ? (
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ChevronRight
                className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            )}
          </span>
        </div>
      </Link>
    </Card>
  );
}
