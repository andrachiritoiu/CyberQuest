import type { EmlClue } from "../services/emlService";

/** Documented clue strengths. No "critical" level exists in the EML contract. */
export type IndicatorThreshold = "high" | "medium" | "low";

export const INDICATOR_THRESHOLD_STORAGE_KEY =
  "cyberquest.analysis.threshold.v1";

export const DEFAULT_INDICATOR_THRESHOLD: IndicatorThreshold = "high";

export const INDICATOR_THRESHOLDS: IndicatorThreshold[] = [
  "high",
  "medium",
  "low",
];

const RANKS: Record<IndicatorThreshold, number> = {
  high: 3,
  medium: 2,
  low: 1,
};

export function strengthRank(strength: string): number {
  return RANKS[strength.trim().toLowerCase() as IndicatorThreshold] ?? 0;
}

export function isAtOrAboveThreshold(
  strength: string,
  threshold: IndicatorThreshold,
): boolean {
  const rank = strengthRank(strength);
  return rank > 0 && rank >= RANKS[threshold];
}

export function countAtOrAboveThreshold(
  clues: EmlClue[],
  threshold: IndicatorThreshold,
): number {
  return clues.filter((clue) =>
    isAtOrAboveThreshold(clue.strength, threshold),
  ).length;
}

export function readIndicatorThreshold(): IndicatorThreshold {
  try {
    const stored = window.localStorage.getItem(
      INDICATOR_THRESHOLD_STORAGE_KEY,
    );
    return INDICATOR_THRESHOLDS.includes(stored as IndicatorThreshold)
      ? (stored as IndicatorThreshold)
      : DEFAULT_INDICATOR_THRESHOLD;
  } catch {
    return DEFAULT_INDICATOR_THRESHOLD;
  }
}

export function saveIndicatorThreshold(
  threshold: IndicatorThreshold,
): void {
  try {
    window.localStorage.setItem(INDICATOR_THRESHOLD_STORAGE_KEY, threshold);
  } catch {
    // The in-memory setting still applies when storage is unavailable.
  }
}
