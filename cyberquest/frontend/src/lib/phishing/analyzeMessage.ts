import { evidenceForRule, normalizeMessage, PHISHING_RULES } from "./rules";
import {
  MAX_MESSAGE_LENGTH,
  type CautionLevel,
  type PhishingAnalysis,
  type PhishingFinding,
  type RecommendationId,
} from "./types";

function cautionLevel(warningCount: number): CautionLevel {
  if (warningCount === 0) {
    return "none";
  }
  return warningCount <= 2 ? "some" : "several";
}

/**
 * Deterministic, local-only rule evaluation.
 * Policy: one finding per rule/category; 0 warnings = "none", 1–2 = "some",
 * 3+ = "several". No randomness, network access or history is involved.
 */
export function analyzeMessage(input: string): PhishingAnalysis {
  const truncated = input.length > MAX_MESSAGE_LENGTH;
  const limited = truncated ? input.slice(0, MAX_MESSAGE_LENGTH) : input;
  const normalized = normalizeMessage(limited);

  const findings: PhishingFinding[] = [];
  for (const rule of PHISHING_RULES) {
    const evidence = evidenceForRule(rule, limited, normalized);
    if (evidence.length === 0) {
      continue;
    }
    findings.push({
      ruleId: rule.id,
      category: rule.category,
      titleKey: rule.titleKey,
      explanationKey: rule.explanationKey,
      evidence,
    });
  }

  return {
    level: cautionLevel(findings.length),
    findings,
    warningCount: findings.length,
    truncated,
    normalizedLength: normalized.text.length,
  };
}

/** Recommendations are derived only from detected categories, never from AI. */
export function recommendationsFor(
  analysis: PhishingAnalysis,
): RecommendationId[] {
  const categories = new Set(
    analysis.findings.map((finding) => finding.category),
  );
  const recommendations: RecommendationId[] = [];

  if (categories.has("links")) {
    recommendations.push("doNotClick");
  }
  if (categories.has("sensitiveInfo")) {
    recommendations.push("doNotShare");
  }
  if (categories.has("financial")) {
    recommendations.push("doNotSendMoney");
  }
  if (categories.has("urgency")) {
    recommendations.push("slowDown");
  }

  recommendations.push("verifyOfficial", "askTrusted", "noGuarantee");
  return [...new Set(recommendations)];
}
