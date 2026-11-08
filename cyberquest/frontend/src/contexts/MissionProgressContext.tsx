import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  evaluateAchievements,
  levelInfoForXp,
  type AchievementState,
  type ActivityKind,
  type ActivityMap,
  type ActivityRecord,
  type LevelInfo,
} from "../lib/progress";

const STORAGE_KEY = "cyberquest.missions.v1";

export interface ActivityCompletion {
  key: string;
  xp: number;
  kind: ActivityKind;
  code?: string;
  zoneId?: string | null;
}

interface MissionProgressValue {
  xp: number;
  completedCount: number;
  activities: ActivityMap;
  levelInfo: LevelInfo;
  achievements: AchievementState[];
  isCompleted: (key: string) => boolean;
  completedAt: (key: string) => string | null;
  /**
   * Records an activity once and returns whether it was newly completed.
   * Future D15/D16 games and quizzes call this same entry point so XP cannot
   * be awarded twice and the security score is never touched.
   */
  completeActivity: (activity: ActivityCompletion) => boolean;
}

const MissionProgressContext = createContext<MissionProgressValue | null>(null);

function readStoredProgress(): ActivityMap {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {};
    }
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") {
      return {};
    }
    const missions = (parsed as { missions?: unknown }).missions;
    if (!missions || typeof missions !== "object") {
      return {};
    }
    const result: ActivityMap = {};
    for (const [key, value] of Object.entries(missions)) {
      if (!value || typeof value !== "object") {
        continue;
      }
      const record = value as Record<string, unknown>;
      const xp =
        typeof record.xp === "number" && Number.isFinite(record.xp)
          ? Math.max(0, Math.floor(record.xp))
          : 0;
      const kind: ActivityKind | undefined =
        record.kind === "mission" ||
        record.kind === "quiz" ||
        record.kind === "game"
          ? record.kind
          : undefined;
      result[key] = {
        completedAt:
          typeof record.completedAt === "string" ? record.completedAt : "",
        xp,
        ...(kind ? { kind } : {}),
        ...(typeof record.code === "string" ? { code: record.code } : {}),
        ...(typeof record.zoneId === "string"
          ? { zoneId: record.zoneId }
          : record.zoneId === null
            ? { zoneId: null }
            : {}),
      };
    }
    return result;
  } catch {
    return {};
  }
}

function persistProgress(progress: ActivityMap) {
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ version: 1, missions: progress }),
    );
  } catch {
    // Progress stays in memory when storage is unavailable.
  }
}

export function MissionProgressProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [progress, setProgress] = useState<ActivityMap>(readStoredProgress);

  const completeActivity = useCallback(
    (activity: ActivityCompletion): boolean => {
      if (!activity.key || progress[activity.key]) {
        return false;
      }
      const record: ActivityRecord = {
        completedAt: new Date().toISOString(),
        xp:
          typeof activity.xp === "number" && Number.isFinite(activity.xp)
            ? Math.max(0, Math.floor(activity.xp))
            : 0,
        kind: activity.kind,
        ...(activity.code ? { code: activity.code } : {}),
        ...(activity.zoneId !== undefined ? { zoneId: activity.zoneId } : {}),
      };
      const next: ActivityMap = { ...progress, [activity.key]: record };
      setProgress(next);
      persistProgress(next);
      return true;
    },
    [progress],
  );

  const isCompleted = useCallback(
    (key: string) => Boolean(progress[key]),
    [progress],
  );

  const completedAt = useCallback(
    (key: string) => progress[key]?.completedAt || null,
    [progress],
  );

  const xp = useMemo(
    () =>
      Object.values(progress).reduce((total, activity) => total + activity.xp, 0),
    [progress],
  );

  const levelInfo = useMemo(() => levelInfoForXp(xp), [xp]);
  const achievements = useMemo(
    () => evaluateAchievements(progress),
    [progress],
  );

  const value = useMemo(
    () => ({
      xp,
      completedCount: Object.keys(progress).length,
      activities: progress,
      levelInfo,
      achievements,
      isCompleted,
      completedAt,
      completeActivity,
    }),
    [
      xp,
      progress,
      levelInfo,
      achievements,
      isCompleted,
      completedAt,
      completeActivity,
    ],
  );

  return (
    <MissionProgressContext.Provider value={value}>
      {children}
    </MissionProgressContext.Provider>
  );
}

export function useMissionProgress(): MissionProgressValue {
  const context = useContext(MissionProgressContext);
  if (!context) {
    throw new Error(
      "useMissionProgress must be used inside MissionProgressProvider.",
    );
  }
  return context;
}
