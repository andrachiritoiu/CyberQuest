import type { TranslationKey } from "../i18n";

export type ActivityKind = "mission" | "quiz" | "game";

export interface ActivityRecord {
  completedAt: string;
  /** XP recorded when this activity was first completed. */
  xp: number;
  /** Missing on pre-D14 records, which were all missions. */
  kind?: ActivityKind;
  code?: string;
  zoneId?: string | null;
}

export type ActivityMap = Record<string, ActivityRecord>;

/**
 * Central XP policy: every 100 XP raises the learning level by one.
 * Missions award 20 XP only for codes documented in content/missions.json.
 * Future quizzes/games must pass their own documented XP when they call
 * completeActivity; no XP is granted for an activity twice.
 */
export const XP_PER_LEVEL = 100;

/** Deterministic reward for the first completed Phishing Detective session. */
export const PHISHING_GAME_XP = 20;

/** Deterministic reward for the first completed Password Hero session. */
export const PASSWORD_GAME_XP = 20;

/** Stable activity key shared by the hub and the game page. */
export function gameActivityKey(gameId: string): string {
  return `game:${gameId}`;
}

export interface LevelInfo {
  level: number;
  current: number;
  required: number;
  percent: number;
  totalXp: number;
  nextLevel: number;
}

export function levelInfoForXp(totalXp: number): LevelInfo {
  const xp =
    typeof totalXp === "number" && Number.isFinite(totalXp)
      ? Math.max(0, Math.floor(totalXp))
      : 0;
  const level = Math.floor(xp / XP_PER_LEVEL) + 1;
  const current = xp % XP_PER_LEVEL;
  return {
    level,
    current,
    required: XP_PER_LEVEL,
    percent: Math.round((current / XP_PER_LEVEL) * 100),
    totalXp: xp,
    nextLevel: level + 1,
  };
}

export type AchievementIconKey =
  | "trophy"
  | "star"
  | "compass"
  | "book"
  | "shield"
  | "key";

export type AchievementId =
  | "firstMission"
  | "firstGame"
  | "passwordHero"
  | "threeActivities"
  | "zoneExplorer"
  | "firstQuiz";

export interface AchievementContext {
  activities: ActivityMap;
  completedCount: number;
  missionCount: number;
  completedZoneIds: Set<string>;
  hasKind: (kind: ActivityKind) => boolean;
}

export interface AchievementDefinition {
  id: AchievementId;
  icon: AchievementIconKey;
  titleKey: TranslationKey;
  descriptionKey: TranslationKey;
  target: number;
  progress: (context: AchievementContext) => number;
}

export interface AchievementState extends AchievementDefinition {
  current: number;
  unlocked: boolean;
}

export const ACHIEVEMENTS: AchievementDefinition[] = [
  {
    id: "firstMission",
    icon: "trophy",
    titleKey: "achievements.firstMission.title",
    descriptionKey: "achievements.firstMission.description",
    target: 1,
    progress: (context) => Math.min(context.missionCount, 1),
  },
  {
    id: "firstGame",
    icon: "shield",
    titleKey: "achievements.firstGame.title",
    descriptionKey: "achievements.firstGame.description",
    target: 1,
    progress: (context) => (context.hasKind("game") ? 1 : 0),
  },
  {
    id: "passwordHero",
    icon: "key",
    titleKey: "achievements.passwordHero.title",
    descriptionKey: "achievements.passwordHero.description",
    target: 1,
    progress: (context) =>
      context.activities[gameActivityKey("password-hero")] ? 1 : 0,
  },
  {
    id: "threeActivities",
    icon: "star",
    titleKey: "achievements.threeActivities.title",
    descriptionKey: "achievements.threeActivities.description",
    target: 3,
    progress: (context) => Math.min(context.completedCount, 3),
  },
  {
    id: "zoneExplorer",
    icon: "compass",
    titleKey: "achievements.zoneExplorer.title",
    descriptionKey: "achievements.zoneExplorer.description",
    target: 3,
    progress: (context) => Math.min(context.completedZoneIds.size, 3),
  },
  {
    id: "firstQuiz",
    icon: "book",
    titleKey: "achievements.firstQuiz.title",
    descriptionKey: "achievements.firstQuiz.description",
    target: 1,
    progress: (context) => (context.hasKind("quiz") ? 1 : 0),
  },
];

export function buildAchievementContext(
  activities: ActivityMap,
): AchievementContext {
  const records = Object.values(activities);
  const completedZoneIds = new Set<string>();
  let missionCount = 0;
  for (const record of records) {
    if (record.kind === "mission" || record.kind === undefined) {
      missionCount += 1;
      if (record.zoneId) {
        completedZoneIds.add(record.zoneId);
      }
    }
  }
  return {
    activities,
    completedCount: records.length,
    missionCount,
    completedZoneIds,
    hasKind: (kind) => records.some((record) => record.kind === kind),
  };
}

export function evaluateAchievements(
  activities: ActivityMap,
): AchievementState[] {
  const context = buildAchievementContext(activities);
  return ACHIEVEMENTS.map((definition) => {
    const current = Math.max(
      0,
      Math.min(definition.target, definition.progress(context)),
    );
    return {
      ...definition,
      current,
      unlocked: current >= definition.target,
    };
  });
}
