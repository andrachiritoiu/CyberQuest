import { describe, expect, it } from "vitest";
import {
  AWARENESS_CATEGORIES,
  PHISHING_AWARENESS_SCENARIOS,
  type AwarenessCategory,
} from "./scenarios";

function nonEmpty(value: { en: string; ro: string }): boolean {
  return value.en.trim().length > 0 && value.ro.trim().length > 0;
}

describe("PHISHING_AWARENESS_SCENARIOS", () => {
  it("contains exactly one scenario in each of the four categories", () => {
    expect(PHISHING_AWARENESS_SCENARIOS).toHaveLength(4);
    const categories = new Set<AwarenessCategory>(
      PHISHING_AWARENESS_SCENARIOS.map((scenario) => scenario.category),
    );
    expect(categories.size).toBe(4);
    for (const category of AWARENESS_CATEGORIES) {
      expect(categories.has(category)).toBe(true);
    }
  });

  it("has unique ids and 2–3 options with a valid correct answer", () => {
    const ids = new Set<string>();
    for (const scenario of PHISHING_AWARENESS_SCENARIOS) {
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
    for (const scenario of PHISHING_AWARENESS_SCENARIOS) {
      expect(scenario.sender.trim().length).toBeGreaterThan(0);
      expect(scenario.senderDetail.trim().length).toBeGreaterThan(0);
      expect(nonEmpty(scenario.message)).toBe(true);
      expect(nonEmpty(scenario.question)).toBe(true);
      expect(nonEmpty(scenario.explanation)).toBe(true);
      expect(nonEmpty(scenario.recommendation)).toBe(true);
      expect(scenario.indicators.en.length).toBeGreaterThanOrEqual(2);
      expect(scenario.indicators.ro.length).toBeGreaterThanOrEqual(2);
      for (const option of scenario.options) {
        expect(nonEmpty(option.text)).toBe(true);
      }
    }
  });

  it("uses plain text without clickable protocols or real links", () => {
    for (const scenario of PHISHING_AWARENESS_SCENARIOS) {
      const text = `${scenario.message.en} ${scenario.message.ro} ${scenario.senderDetail}`;
      expect(text).not.toMatch(/https?:\/\//i);
      expect(text).not.toMatch(/www\./i);
    }
  });
});
