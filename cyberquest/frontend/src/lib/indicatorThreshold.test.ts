import { beforeEach, describe, expect, it } from "vitest";
import type { EmlClue } from "../services/emlService";
import {
  countAtOrAboveThreshold,
  DEFAULT_INDICATOR_THRESHOLD,
  INDICATOR_THRESHOLD_STORAGE_KEY,
  isAtOrAboveThreshold,
  readIndicatorThreshold,
  saveIndicatorThreshold,
  strengthRank,
} from "./indicatorThreshold";

function clue(strength: string): EmlClue {
  return {
    code: "SPF_FAIL",
    strength,
    evidence: "spf=fail",
    explanation: { ro: "", en: "" },
  };
}

beforeEach(() => {
  localStorage.clear();
});

describe("indicator threshold", () => {
  it("uses the documented high/medium/low strengths only", () => {
    expect(strengthRank("high")).toBe(3);
    expect(strengthRank("medium")).toBe(2);
    expect(strengthRank("low")).toBe(1);
    expect(strengthRank("critical")).toBe(0);
    expect(strengthRank("")).toBe(0);
  });

  it("compares strengths at or above the selected threshold", () => {
    expect(isAtOrAboveThreshold("high", "high")).toBe(true);
    expect(isAtOrAboveThreshold("medium", "high")).toBe(false);
    expect(isAtOrAboveThreshold("medium", "medium")).toBe(true);
    expect(isAtOrAboveThreshold("low", "medium")).toBe(false);
    expect(isAtOrAboveThreshold("low", "low")).toBe(true);
    expect(isAtOrAboveThreshold("unknown", "low")).toBe(false);
  });

  it("counts matching clues without changing backend order", () => {
    const clues = [clue("high"), clue("low"), clue("medium"), clue("high")];
    expect(countAtOrAboveThreshold(clues, "high")).toBe(2);
    expect(countAtOrAboveThreshold(clues, "medium")).toBe(3);
    expect(countAtOrAboveThreshold(clues, "low")).toBe(4);
  });

  it("defaults to high and persists a valid local choice separately", () => {
    expect(DEFAULT_INDICATOR_THRESHOLD).toBe("high");
    expect(readIndicatorThreshold()).toBe("high");
    saveIndicatorThreshold("medium");
    expect(localStorage.getItem(INDICATOR_THRESHOLD_STORAGE_KEY)).toBe(
      "medium",
    );
    expect(readIndicatorThreshold()).toBe("medium");
  });

  it("ignores invalid stored values", () => {
    localStorage.setItem(INDICATOR_THRESHOLD_STORAGE_KEY, "critical");
    expect(readIndicatorThreshold()).toBe("high");
  });
});
