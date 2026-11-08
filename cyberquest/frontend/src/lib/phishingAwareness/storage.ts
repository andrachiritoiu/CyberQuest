import { awarenessScore } from "./score";

/** Deliberately separate from network, mission/XP and preference storage. */
export const PHISHING_AWARENESS_STORAGE_KEY =
  "cyberquest.phishingAwareness.v1";

export interface AwarenessResult {
  correct: number;
  total: number;
  score: number;
  completedAt: string;
}

/** Stores only the aggregate result; answers and personal data are not kept. */
export function createAwarenessResult(
  correct: number,
  total: number,
): AwarenessResult {
  const safeTotal = Math.max(1, Math.trunc(total));
  const safeCorrect = Math.min(
    safeTotal,
    Math.max(0, Math.trunc(correct)),
  );
  return {
    correct: safeCorrect,
    total: safeTotal,
    score: awarenessScore(safeCorrect, safeTotal),
    completedAt: new Date().toISOString(),
  };
}

export function readAwarenessResult(): AwarenessResult | null {
  try {
    const raw = window.localStorage.getItem(PHISHING_AWARENESS_STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") {
      return null;
    }
    const record = parsed as Record<string, unknown>;
    const correct = record.correct;
    const total = record.total;
    const score = record.score;
    const completedAt = record.completedAt;
    if (
      typeof correct !== "number" ||
      !Number.isInteger(correct) ||
      typeof total !== "number" ||
      !Number.isInteger(total) ||
      total <= 0 ||
      correct < 0 ||
      correct > total ||
      typeof score !== "number" ||
      score !== awarenessScore(correct, total) ||
      typeof completedAt !== "string" ||
      Number.isNaN(Date.parse(completedAt))
    ) {
      return null;
    }
    return { correct, total, score, completedAt };
  } catch {
    return null;
  }
}

export function saveAwarenessResult(result: AwarenessResult): void {
  try {
    window.localStorage.setItem(
      PHISHING_AWARENESS_STORAGE_KEY,
      JSON.stringify(result),
    );
  } catch {
    // Storage can be unavailable; the current session still shows the score.
  }
}
