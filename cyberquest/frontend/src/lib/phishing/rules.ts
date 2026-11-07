import type { PhishingRule } from "./types";

/**
 * Romanian letters that do not reliably decompose under NFD. Normalization is
 * deterministic and keeps an index map so evidence can be taken from the
 * original text (including its diacritics) for display.
 */
const ROMANIAN_FOLD: Record<string, string> = {
  ă: "a",
  â: "a",
  î: "i",
  ș: "s",
  ş: "s",
  ț: "t",
  ţ: "t",
};

export interface NormalizedMessage {
  text: string;
  /** For each normalized character, the index of the original character. */
  originalIndex: number[];
}

export function normalizeMessage(input: string): NormalizedMessage {
  const chars: string[] = [];
  const originalIndex: number[] = [];
  for (let index = 0; index < input.length; index += 1) {
    const lower = input[index].toLowerCase();
    const folded = ROMANIAN_FOLD[lower] ?? lower;
    for (const character of folded) {
      chars.push(character);
      originalIndex.push(index);
    }
  }
  return { text: chars.join(""), originalIndex };
}

const TLD =
  "(?:com|net|org|ro|info|biz|xyz|top|click|link|app|io|co|me|uk|de|fr|eu|online|site|shop|live|example)";

const URGENCY_EN = new RegExp(
  "\\b(?:act now|immediate action(?: required)?|urgent(?:ly)?|right away|as soon as possible|last warning|final notice|final warning|time is running out|within \\d{1,3} (?:minutes?|hours?)|in the next \\d{1,3} (?:minutes?|hours?)|account (?:will be|is|has been) (?:blocked|suspended|closed|limited)|verify (?:your )?account (?:now|immediately)|respond immediately)\\b",
  "g",
);

const URGENCY_RO = new RegExp(
  "\\b(?:actioneaza acum|acum imediat|imediat|urgent\\w*|in urmatoarele \\d{1,3} (?:minute?|ore)|contul (?:va fi|este|a fost) (?:blocat|suspendat|inchis|limitat)|ultima avertizare|ultima sansa|timpul expira|verifica-ti contul|verifica contul)\\b",
  "g",
);

const SENSITIVE_EN = new RegExp(
  "\\b(?:password|passcode|pin|otp|one[- ]time (?:code|password)|verification code|security code|sms code|card number|cvv|cvc|iban|bank details|account number|social security|login details|credentials)\\b",
  "g",
);

const SENSITIVE_RO = new RegExp(
  "\\b(?:parola|parolele|pin|cod(?:ul)? (?:de )?verificare|cod(?:ul)? (?:primit )?(?:prin )?sms|cod(?:ul)? de (?:o )?singura folosinta|datele? (?:de )?card\\w*|numar(?:ul)? (?:de )?card\\w*|date bancare|numar(?:ul)? de cont|datele? de conectare|credentiale|cnp|buletin|act de identitate)\\b",
  "g",
);

const LINKS = new RegExp(
  `(?:https?:\\/\\/|www\\.)[^\\s<>"']+|\\b[a-z0-9][a-z0-9-]*(?:\\.[a-z0-9-]+)*\\.${TLD}\\b(?:\\/[^\\s<>"']*)?`,
  "g",
);

const FINANCIAL_EN = new RegExp(
  "\\b(?:pay (?:now|today|immediately|the fee|a fee|a \\d+ (?:lei|euro|ron|usd|eur)|\\d+ (?:lei|euro|ron|usd|eur))|payment (?:required|needed|of \\d+)|send (?:money|\\d+ (?:lei|euro|ron|usd|eur))|bank transfer|wire transfer|money transfer|transfer (?:the )?(?:money|funds|\\d+)|gift cards?|processing fee|delivery fee|customs fee|outstanding balance|bitcoin|cryptocurrency|crypto wallet|western union)\\b",
  "g",
);

const FINANCIAL_RO = new RegExp(
  "\\b(?:plateste|platiti|plata (?:unei )?taxe|taxa (?:de )?(?:livrare|procesare|vamala)|transfer (?:de )?bani|transfer bancar|carduri? cadou|rambursare|bitcoin|criptomoned\\w*|western union)\\b",
  "g",
);

const REWARD_EN = new RegExp(
  "\\b(?:congratulations|you(?:'ve| have)? won|winner|lottery|jackpot|prize|giveaway|claim (?:your|the) (?:prize|reward|gift)|free (?:gift|money|voucher)|reward awaiting)\\b",
  "g",
);

const REWARD_RO = new RegExp(
  "\\b(?:felicitari|ai castigat|castigator|premiu\\w*|loteria|jackpot|revendica\\w* (?:premiul|recompensa|cadoul)|cadou gratuit|recompensa)\\b",
  "g",
);

/** Detection rules are ordered and evaluated once each, deterministically. */
export const PHISHING_RULES: PhishingRule[] = [
  {
    id: "urgency",
    category: "urgency",
    titleKey: "phishingCheck.rule.urgency.title",
    explanationKey: "phishingCheck.rule.urgency.explanation",
    patterns: [URGENCY_EN, URGENCY_RO],
  },
  {
    id: "sensitiveInfo",
    category: "sensitiveInfo",
    titleKey: "phishingCheck.rule.sensitiveInfo.title",
    explanationKey: "phishingCheck.rule.sensitiveInfo.explanation",
    patterns: [SENSITIVE_EN, SENSITIVE_RO],
  },
  {
    id: "links",
    category: "links",
    titleKey: "phishingCheck.rule.links.title",
    explanationKey: "phishingCheck.rule.links.explanation",
    patterns: [LINKS],
  },
  {
    id: "financial",
    category: "financial",
    titleKey: "phishingCheck.rule.financial.title",
    explanationKey: "phishingCheck.rule.financial.explanation",
    patterns: [FINANCIAL_EN, FINANCIAL_RO],
  },
  {
    id: "reward",
    category: "reward",
    titleKey: "phishingCheck.rule.reward.title",
    explanationKey: "phishingCheck.rule.reward.explanation",
    patterns: [REWARD_EN, REWARD_RO],
  },
];

interface MatchSpan {
  start: number;
  end: number;
}

const MAX_EVIDENCE = 3;
const MAX_EVIDENCE_LENGTH = 120;

function toOriginalSlice(
  original: string,
  normalized: NormalizedMessage,
  span: MatchSpan,
): string {
  const first = normalized.originalIndex[span.start];
  const last = normalized.originalIndex[span.end - 1];
  if (first === undefined || last === undefined) {
    return "";
  }
  return original
    .slice(first, last + 1)
    .replace(/\s+/g, " ")
    .replace(/^[("'[]+/, "")
    .replace(/[.,;:!?)\]}"']+$/, "")
    .trim()
    .slice(0, MAX_EVIDENCE_LENGTH);
}

function isInsideEmail(
  original: string,
  normalized: NormalizedMessage,
  span: MatchSpan,
): boolean {
  const first = normalized.originalIndex[span.start];
  if (first === undefined) {
    return false;
  }
  return first > 0 && original[first - 1] === "@";
}

export function evidenceForRule(
  rule: PhishingRule,
  original: string,
  normalized: NormalizedMessage,
): string[] {
  const spans: MatchSpan[] = [];

  for (const pattern of rule.patterns) {
    const expression = new RegExp(
      pattern.source,
      pattern.flags.includes("g") ? pattern.flags : `${pattern.flags}g`,
    );
    let match: RegExpExecArray | null;
    while ((match = expression.exec(normalized.text)) !== null) {
      if (match[0].length === 0) {
        expression.lastIndex += 1;
        continue;
      }
      spans.push({ start: match.index, end: match.index + match[0].length });
      if (spans.length >= 40) {
        break;
      }
    }
  }

  spans.sort((a, b) => a.start - b.start || a.end - b.end);

  const evidence: string[] = [];
  const seen = new Set<string>();
  for (const span of spans) {
    if (rule.id === "links" && isInsideEmail(original, normalized, span)) {
      continue;
    }
    const text = toOriginalSlice(original, normalized, span);
    if (!text) {
      continue;
    }
    const key = text.toLowerCase();
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    evidence.push(text);
    if (evidence.length >= MAX_EVIDENCE) {
      break;
    }
  }
  return evidence;
}
