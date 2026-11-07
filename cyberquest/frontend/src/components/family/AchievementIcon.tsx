import {
  BookOpenCheck,
  Compass,
  KeyRound,
  ShieldCheck,
  Star,
  Trophy,
  type LucideIcon,
} from "lucide-react";
import type { AchievementIconKey } from "../../lib/progress";

const ICONS: Record<AchievementIconKey, LucideIcon> = {
  trophy: Trophy,
  star: Star,
  compass: Compass,
  book: BookOpenCheck,
  shield: ShieldCheck,
  key: KeyRound,
};

export function AchievementIcon({
  icon,
  className,
}: {
  icon: AchievementIconKey;
  className?: string;
}) {
  const Icon = ICONS[icon];
  return <Icon className={className} aria-hidden="true" />;
}
