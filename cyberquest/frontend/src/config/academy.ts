import {
  Globe2,
  KeyRound,
  MailWarning,
  type LucideIcon,
} from "lucide-react";
import type { TranslationKey } from "../i18n";

export type AcademyGameId =
  | "phishing-detective"
  | "password-hero"
  | "spot-the-danger";

export interface AcademyGame {
  id: AcademyGameId;
  titleKey: TranslationKey;
  descriptionKey: TranslationKey;
  icon: LucideIcon;
  accentClass: string;
  iconClass: string;
  xp: number;
}

export const ACADEMY_GAMES: AcademyGame[] = [
  {
    id: "phishing-detective",
    titleKey: "academy.game.phishing.title",
    descriptionKey: "academy.game.phishing.description",
    icon: MailWarning,
    accentClass: "from-violette-500/70 via-violette-400/30 to-transparent",
    iconClass: "bg-violette-400/15 text-violette-300 ring-violette-400/25",
    xp: 50,
  },
  {
    id: "password-hero",
    titleKey: "academy.game.password.title",
    descriptionKey: "academy.game.password.description",
    icon: KeyRound,
    accentClass: "from-amber-400/80 via-amber-300/30 to-transparent",
    iconClass: "bg-amber-400/15 text-amber-300 ring-amber-400/25",
    xp: 60,
  },
  {
    id: "spot-the-danger",
    titleKey: "academy.game.danger.title",
    descriptionKey: "academy.game.danger.description",
    icon: Globe2,
    accentClass: "from-aqua-400/80 via-aqua-300/30 to-transparent",
    iconClass: "bg-aqua-400/15 text-aqua-300 ring-aqua-400/25",
    xp: 70,
  },
];

export function findAcademyGame(
  gameId: string | undefined,
): AcademyGame | undefined {
  return ACADEMY_GAMES.find((game) => game.id === gameId);
}
