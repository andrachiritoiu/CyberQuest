import { describe, expect, it } from "vitest";
import {
  SCAM_SCENARIOS,
  SCENARIO_CATEGORIES,
  type ScamCategory,
} from "./scenarios";

function nonEmpty(value: { en: string; ro: string }): boolean {
  return value.en.trim().length > 0 && value.ro.trim().length > 0;
}

describe("SCAM_SCENARIOS", () => {
  it("contains at least eight scenarios covering every category", () => {
    expect(SCAM_SCENARIOS.length).toBeGreaterThanOrEqual(8);
    const categories = new Set<ScamCategory>(
      SCAM_SCENARIOS.map((scenario) => scenario.category),
    );
    for (const category of SCENARIO_CATEGORIES) {
      expect(categories.has(category)).toBe(true);
      expect(
        SCAM_SCENARIOS.filter((scenario) => scenario.category === category)
          .length,
      ).toBeGreaterThanOrEqual(2);
    }
  });

  it("has unique ids and 2–3 options with a valid correct answer", () => {
    const ids = new Set<string>();
    for (const scenario of SCAM_SCENARIOS) {
      expect(ids.has(scenario.id)).toBe(false);
      ids.add(scenario.id);
      expect(scenario.options.length).toBeGreaterThanOrEqual(2);
      expect(scenario.options.length).toBeLessThanOrEqual(3);
      expect(
        scenario.options.some(
          (option) => option.id === scenario.correctOptionId,
        ),
      ).toBe(true);
    }
  });

  it("provides complete Romanian and English content", () => {
    for (const scenario of SCAM_SCENARIOS) {
      expect(nonEmpty(scenario.situation)).toBe(true);
      expect(nonEmpty(scenario.question)).toBe(true);
      expect(nonEmpty(scenario.explanation)).toBe(true);
      expect(nonEmpty(scenario.advice)).toBe(true);
      for (const option of scenario.options) {
        expect(nonEmpty(option.text)).toBe(true);
      }
    }
  });
});
