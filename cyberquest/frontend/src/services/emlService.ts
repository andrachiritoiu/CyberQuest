import type { LocalizedText } from "../types";
import { apiRequest } from "./api";

/** Verified in docs/api.md and EmlController. */
export const EML_ANALYZE_ENDPOINT = "/api/eml/analyze";
export const EML_FILE_FIELD = "file";
/** Backend limit: files larger than 1 MB are rejected with EML_TOO_LARGE. */
export const MAX_EML_BYTES = 1024 * 1024;

export interface EmlClue {
  code: string;
  strength: string;
  evidence: string;
  explanation: LocalizedText;
}

export interface EmlHeaders {
  from: string | null;
  replyTo: string | null;
  returnPath: string | null;
  subject: string | null;
  date: string | null;
  receivedHops: number | null;
}

export interface EmlLink {
  displayDomain: string | null;
  targetDomainDefanged: string;
  mismatch: boolean;
}

export interface EmlAttachment {
  filenameSanitized: string;
  declaredType: string | null;
  size: number | null;
}

export interface EmlAuthentication {
  spf: string | null;
  dkim: string | null;
  dmarc: string | null;
}

export interface EmlAnalysis {
  clues: EmlClue[];
  headers: EmlHeaders;
  links: EmlLink[];
  attachments: EmlAttachment[];
  authentication: EmlAuthentication;
  limitations: LocalizedText[];
  /** True when the response omitted or mistyped documented sections. */
  partial: boolean;
}

function objectOrNull(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function stringOrNull(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value : null;
}

function localized(value: unknown): LocalizedText | null {
  const record = objectOrNull(value);
  if (!record) {
    return null;
  }
  const ro = typeof record.ro === "string" ? record.ro : "";
  const en = typeof record.en === "string" ? record.en : "";
  if (!ro && !en) {
    return null;
  }
  return { ro: ro || en, en: en || ro };
}

function numberOrNull(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

/** Only documented snake_case fields are read; nothing is inferred. */
export function normalizeEmlAnalysis(raw: unknown): EmlAnalysis {
  const record = objectOrNull(raw);
  if (!record) {
    return {
      clues: [],
      headers: {
        from: null,
        replyTo: null,
        returnPath: null,
        subject: null,
        date: null,
        receivedHops: null,
      },
      links: [],
      attachments: [],
      authentication: { spf: null, dkim: null, dmarc: null },
      limitations: [],
      partial: true,
    };
  }

  const rawClues = Array.isArray(record.clues) ? record.clues : null;
  const clues: EmlClue[] = (rawClues ?? []).flatMap((value) => {
    const clue = objectOrNull(value);
    if (!clue || typeof clue.code !== "string") {
      return [];
    }
    const explanation = localized({
      ro: clue.explanation_ro,
      en: clue.explanation_en,
    });
    return [
      {
        code: clue.code,
        strength:
          typeof clue.strength === "string" ? clue.strength : "",
        evidence: typeof clue.evidence === "string" ? clue.evidence : "",
        explanation: explanation ?? { ro: "", en: "" },
      },
    ];
  });

  const rawHeaders = objectOrNull(record.headers);
  const rawLinks = Array.isArray(record.links) ? record.links : null;
  const rawAttachments = Array.isArray(record.attachments)
    ? record.attachments
    : null;
  const rawAuthentication = objectOrNull(record.authentication);
  const rawLimitations = Array.isArray(record.limitations)
    ? record.limitations
    : null;

  const links: EmlLink[] = (rawLinks ?? []).flatMap((value) => {
    const link = objectOrNull(value);
    if (!link || typeof link.target_domain_defanged !== "string") {
      return [];
    }
    return [
      {
        displayDomain: stringOrNull(link.display_domain),
        targetDomainDefanged: link.target_domain_defanged,
        mismatch: link.mismatch === true,
      },
    ];
  });

  const attachments: EmlAttachment[] = (rawAttachments ?? []).flatMap(
    (value) => {
      const attachment = objectOrNull(value);
      if (!attachment) {
        return [];
      }
      return [
        {
          filenameSanitized:
            typeof attachment.filename_sanitized === "string"
              ? attachment.filename_sanitized
              : "",
          declaredType: stringOrNull(attachment.declared_type),
          size: numberOrNull(attachment.size),
        },
      ];
    },
  );

  const limitations = (rawLimitations ?? []).flatMap((value) => {
    const text = localized(value);
    return text ? [text] : [];
  });

  const partial =
    rawClues === null ||
    rawHeaders === null ||
    rawLinks === null ||
    rawAttachments === null ||
    rawAuthentication === null ||
    rawLimitations === null;

  return {
    clues,
    headers: {
      from: stringOrNull(rawHeaders?.from),
      replyTo: stringOrNull(rawHeaders?.reply_to),
      returnPath: stringOrNull(rawHeaders?.return_path),
      subject: stringOrNull(rawHeaders?.subject),
      date: stringOrNull(rawHeaders?.date),
      receivedHops: numberOrNull(rawHeaders?.received_hops),
    },
    links,
    attachments,
    authentication: {
      spf: stringOrNull(rawAuthentication?.spf),
      dkim: stringOrNull(rawAuthentication?.dkim),
      dmarc: stringOrNull(rawAuthentication?.dmarc),
    },
    limitations,
    partial,
  };
}

/**
 * Sends the file with the documented multipart field. Content-Type is left
 * unset so the browser adds the boundary; the API client adds the confirm
 * header for the POST.
 */
export async function analyzeEml(file: File): Promise<EmlAnalysis> {
  const formData = new FormData();
  formData.append(EML_FILE_FIELD, file, file.name);
  const raw = await apiRequest<unknown>(EML_ANALYZE_ENDPOINT, {
    method: "POST",
    body: formData,
  });
  return normalizeEmlAnalysis(raw);
}
