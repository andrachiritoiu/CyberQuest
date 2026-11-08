import { createRef } from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { PreferencesProvider } from "../../contexts/PreferencesContext";
import { AnalysisResults } from "../../components/senior/AnalysisResults";
import { en } from "../../i18n/en";
import { analyzeMessage, recommendationsFor } from "./analyzeMessage";
import { MAX_MESSAGE_LENGTH } from "./types";

function ruleIds(input: string): string[] {
  return analyzeMessage(input).findings.map((finding) => finding.ruleId);
}

const BANK = [
  "URGENT: Your bank account will be blocked today.",
  "Verify your account now at bank-verify.example",
  "and confirm your password and the SMS code. Act now.",
].join(" ");

const PARCEL = [
  "Your parcel could not be delivered.",
  "Pay a 3 lei delivery fee within 2 hours at delivery-pay.example",
  "to receive it.",
].join(" ");

const PRIZE = [
  "Congratulations! You have won a 500 lei gift card.",
  "Claim your prize now at prize.example/claim, pay a 10 lei fee",
  "and send your card number to receive it.",
].join(" ");

describe("analyzeMessage", () => {
  it("detects an urgent bank verification request", () => {
    const analysis = analyzeMessage(BANK);
    expect(ruleIds(BANK)).toEqual(
      expect.arrayContaining(["urgency", "sensitiveInfo", "links"]),
    );
    expect(analysis.level).toBe("several");
    expect(analysis.warningCount).toBeGreaterThanOrEqual(3);
    for (const finding of analysis.findings) {
      expect(finding.titleKey).toMatch(/^phishingCheck\.rule\./);
      expect(finding.explanationKey).toMatch(/^phishingCheck\.rule\./);
      expect(finding.explanationKey.length).toBeGreaterThan(0);
    }
  });

  it("detects a fake parcel delivery message", () => {
    const ids = ruleIds(PARCEL);
    expect(ids).toEqual(
      expect.arrayContaining(["urgency", "links", "financial"]),
    );
    expect(analyzeMessage(PARCEL).level).toBe("several");
  });

  it("detects an unexpected prize requiring payment and details", () => {
    const ids = ruleIds(PRIZE);
    expect(ids).toEqual(
      expect.arrayContaining([
        "reward",
        "links",
        "financial",
        "sensitiveInfo",
      ]),
    );
  });

  it("detects a request for a password or verification code", () => {
    const input =
      "Hello, please send your password and the verification code so we can unlock your account.";
    expect(ruleIds(input)).toContain("sensitiveInfo");
    expect(analyzeMessage(input).level).toBe("some");
  });

  it("returns no findings for a benign everyday message", () => {
    const input =
      "Hi Mary, are we still meeting at the library on Friday? I will bring the notes.";
    const analysis = analyzeMessage(input);
    expect(analysis.level).toBe("none");
    expect(analysis.warningCount).toBe(0);
    expect(analysis.findings).toEqual([]);
    expect(en["phishingCheck.assessment.none"].toLowerCase()).not.toBe("safe");
    expect(en["phishingCheck.findingsEmpty"].toLowerCase()).toContain(
      "does not mean",
    );
  });

  it("detects Romanian text with diacritics", () => {
    const input =
      "URGENT: Contul tău va fi blocat. Verifică-ți contul acum și trimite codul de verificare.";
    expect(ruleIds(input)).toEqual(
      expect.arrayContaining(["urgency", "sensitiveInfo"]),
    );
  });

  it("detects Romanian text without diacritics identically", () => {
    const withDiacritics =
      "URGENT: Contul tău va fi blocat. Verifică-ți contul acum și trimite codul de verificare.";
    const withoutDiacritics =
      "URGENT: Contul tau va fi blocat. Verifica-ti contul acum si trimite codul de verificare.";
    expect(ruleIds(withoutDiacritics)).toEqual(ruleIds(withDiacritics));
  });

  it("identifies English link-like text without opening it", () => {
    const input =
      "Please read the details at example.com for more information.";
    const analysis = analyzeMessage(input);
    expect(ruleIds(input)).toEqual(["links"]);
    expect(analysis.level).toBe("some");
    expect(analysis.findings[0]?.evidence.join(" ")).toContain(
      "example.com",
    );
  });

  it("treats HTML-like text as plain text and never calls the network", () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    try {
      const analysis = analyzeMessage(
        "<b>Click here</b> https://evil.example/login",
      );
      expect(analysis.findings.map((finding) => finding.ruleId)).toContain(
        "links",
      );
      expect(fetchSpy).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("handles empty and whitespace-only input", () => {
    for (const input of ["", "   ", "\n\t  "]) {
      const analysis = analyzeMessage(input);
      expect(analysis.level).toBe("none");
      expect(analysis.warningCount).toBe(0);
    }
  });

  it("truncates very long input deterministically", () => {
    const input = "urgent ".repeat(1000);
    const analysis = analyzeMessage(input);
    expect(input.length).toBeGreaterThan(MAX_MESSAGE_LENGTH);
    expect(analysis.truncated).toBe(true);
    expect(analysis.warningCount).toBeGreaterThanOrEqual(1);
    expect(analysis.normalizedLength).toBeLessThanOrEqual(MAX_MESSAGE_LENGTH);
  });

  it("returns identical results for identical input", () => {
    expect(JSON.stringify(analyzeMessage(BANK))).toBe(
      JSON.stringify(analyzeMessage(BANK)),
    );
  });

  it("derives recommendations from detected categories", () => {
    const bank = recommendationsFor(analyzeMessage(BANK));
    expect(bank).toEqual(
      expect.arrayContaining([
        "doNotClick",
        "doNotShare",
        "slowDown",
        "verifyOfficial",
        "askTrusted",
        "noGuarantee",
      ]),
    );
    expect(bank).not.toContain("doNotSendMoney");
  });

  it("renders link evidence as text, never as a clickable link", () => {
    const analysis = analyzeMessage("Open example.com now.");
    render(
      <PreferencesProvider>
        <AnalysisResults analysis={analysis} headingRef={createRef()} />
      </PreferencesProvider>,
    );
    expect(screen.getByText("example.com")).toBeInTheDocument();
    expect(screen.queryAllByRole("link")).toHaveLength(0);
  });
});
