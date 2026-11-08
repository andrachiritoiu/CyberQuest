import { PHISHING_AWARENESS_SCENARIOS } from "./scenarios";

export const AWARENESS_TOTAL = PHISHING_AWARENESS_SCENARIOS.length;

export type AwarenessBand =
  | "start"
  | "developing"
  | "good"
  | "strong"
  | "perfect";

/** Transparent formula: (correct / total) × 100, bounded to 0–100. */
export function awarenessScore(
  correct: number,
  total: number = AWARENESS_TOTAL,
): number {
  if (!Number.isFinite(correct) || !Number.isFinite(total) || total <= 0) {
    return 0;
  }
  const safeTotal = Math.max(1, Math.trunc(total));
  const safeCorrect = Math.min(
    safeTotal,
    Math.max(0, Math.trunc(correct)),
  );
  return Math.round((safeCorrect / safeTotal) * 100);
}

export function awarenessBand(score: number): AwarenessBand {
  if (score >= 100) {
    return "perfect";
  }
  if (score >= 75) {
    return "strong";
  }
  if (score >= 50) {
    return "good";
  }
  if (score >= 25) {
    return "developing";
  }
  return "start";
}
