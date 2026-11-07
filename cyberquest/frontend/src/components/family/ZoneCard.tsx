import {
  Castle,
  ChevronRight,
  FlaskConical,
  Palmtree,
  type LucideIcon,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useTranslation } from "../../hooks/useTranslation";
import type { LearningZoneMeta } from "../../lib/missions";
import { Card } from "../ui/card";

const ZONE_ICONS: Record<LearningZoneMeta["visual"], LucideIcon> = {
  castle: Castle,
  lab: FlaskConical,
  island: Palmtree,
};

interface ZoneCardProps {
  zone: LearningZoneMeta;
  href: string;
  missionCount: number;
  completedCount: number;
}

export function ZoneCard({
  zone,
  href,
  missionCount,
  completedCount,
}: ZoneCardProps) {
  const { t } = useTranslation();
  const Icon = ZONE_ICONS[zone.visual];
  const missionLabel =
    missionCount === 0
      ? t("academy.zonesEmpty")
      : t(
          missionCount === 1
            ? "zones.missionCountOne"
            : "zones.missionCountOther",
          { count: missionCount },
        );

  return (
    <Card
      interactive
      className={`zone-card zone-card-${zone.visual} relative overflow-hidden`}
    >
      <Link
        to={href}
        className="focus-ring group flex h-full flex-col rounded-2xl p-5"
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -top-12 h-32 w-32 rounded-full bg-white/10 blur-2xl transition-transform duration-500 group-hover:scale-125"
        />
        <span className="zone-icon">
          <Icon className="h-7 w-7" aria-hidden="true" />
        </span>

        <h3 className="mt-4 text-xl font-semibold tracking-tight text-white">
          {t(zone.titleKey)}
        </h3>
        <p className="mt-1.5 text-sm leading-relaxed zone-soft">
          {t(zone.subtitleKey)}
        </p>

        <ul className="mt-4 flex flex-wrap gap-1.5">
          {zone.topicKeys.map((topicKey) => (
            <li key={topicKey}>
              <span className="zone-chip">{t(topicKey)}</span>
            </li>
          ))}
        </ul>

        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-5">
          <span className="text-xs font-semibold zone-soft">
            {missionLabel}
            {completedCount > 0
              ? ` · ${t("academy.missionDone")}: ${completedCount}`
              : ""}
          </span>
          <span className="inline-flex items-center gap-1 text-xs font-semibold zone-cta">
            {t("zones.open")}
            <ChevronRight
              className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </span>
        </div>
      </Link>
    </Card>
  );
}
