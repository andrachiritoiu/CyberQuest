import { beforeEach, describe, expect, it } from "vitest";
import {
  awarenessBand,
  awarenessScore,
  AWARENESS_TOTAL,
} from "./score";
import {
  createAwarenessResult,
  PHISHING_AWARENESS_STORAGE_KEY,
  readAwarenessResult,
  saveAwarenessResult,
} from "./storage";

beforeEach(() => {
  localStorage.clear();
});

describe("awarenessScore", () => {
  it("uses (correct / total) × 100 for every possible result", () => {
    expect(AWARENESS_TOTAL).toBe(4);
    expect(awarenessScore(0, 4)).toBe(0);
    expect(awarenessScore(1, 4)).toBe(25);
    expect(awarenessScore(2, 4)).toBe(50);
    expect(awarenessScore(3, 4)).toBe(75);
    expect(awarenessScore(4, 4)).toBe(100);
  });

  it("bounds invalid or out-of-range values", () => {
    expect(awarenessScore(-2, 4)).toBe(0);
    expect(awarenessScore(9, 4)).toBe(100);
    expect(awarenessScore(Number.NaN, 4)).toBe(0);
    expect(awarenessScore(2, 0)).toBe(0);
  });
});

describe("awarenessBand", () => {
  it("maps scores to encouraging bands", () => {
    expect(awarenessBand(0)).toBe("start");
    expect(awarenessBand(25)).toBe("developing");
    expect(awarenessBand(50)).toBe("good");
    expect(awarenessBand(75)).toBe("strong");
    expect(awarenessBand(100)).toBe("perfect");
  });
});

describe("awareness result storage", () => {
  it("stores only the aggregate result under a dedicated key", () => {
    expect(PHISHING_AWARENESS_STORAGE_KEY).toBe(
      "cyberquest.phishingAwareness.v1",
    );
    expect(PHISHING_AWARENESS_STORAGE_KEY).not.toContain("missions");
    expect(PHISHING_AWARENESS_STORAGE_KEY).not.toContain("network");

    const result = createAwarenessResult(3, 4);
    expect(result).toMatchObject({ correct: 3, total: 4, score: 75 });
    saveAwarenessResult(result);

    const stored = JSON.parse(
      localStorage.getItem(PHISHING_AWARENESS_STORAGE_KEY) ?? "{}",
    ) as Record<string, unknown>;
    expect(Object.keys(stored).sort()).toEqual([
      "completedAt",
      "correct",
      "score",
      "total",
    ]);
    expect(readAwarenessResult()).toMatchObject({
      correct: 3,
      total: 4,
      score: 75,
    });
  });

  it("rejects invalid or tampered stored values", () => {
    localStorage.setItem(
      PHISHING_AWARENESS_STORAGE_KEY,
      JSON.stringify({ correct: 9, total: 4, score: 100, completedAt: "x" }),
    );
    expect(readAwarenessResult()).toBeNull();

    localStorage.setItem(PHISHING_AWARENESS_STORAGE_KEY, "not-json");
    expect(readAwarenessResult()).toBeNull();
  });
});
