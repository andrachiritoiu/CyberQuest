import type { TranslationKey } from "../../i18n";

export const MAX_MESSAGE_LENGTH = 5000;

export type PhishingCategory =
  | "urgency"
  | "sensitiveInfo"
  | "links"
  | "financial"
  | "reward";

export type PhishingRuleId =
  | "urgency"
  | "sensitiveInfo"
  | "links"
  | "financial"
  | "reward";

export type CautionLevel = "several" | "some" | "none";

export interface PhishingFinding {
  ruleId: PhishingRuleId;
  category: PhishingCategory;
  titleKey: TranslationKey;
  explanationKey: TranslationKey;
  /** Short text fragments that triggered the rule; always rendered as text. */
  evidence: string[];
}

export interface PhishingAnalysis {
  level: CautionLevel;
  findings: PhishingFinding[];
  warningCount: number;
  /** True when input exceeded MAX_MESSAGE_LENGTH and only the prefix was checked. */
  truncated: boolean;
  /** Length of the normalized text that was analyzed. */
  normalizedLength: number;
}

export type RecommendationId =
  | "doNotClick"
  | "doNotShare"
  | "doNotSendMoney"
  | "slowDown"
  | "verifyOfficial"
  | "askTrusted"
  | "noGuarantee";

export interface PhishingRule {
  id: PhishingRuleId;
  category: PhishingCategory;
  titleKey: TranslationKey;
  explanationKey: TranslationKey;
  patterns: RegExp[];
}
