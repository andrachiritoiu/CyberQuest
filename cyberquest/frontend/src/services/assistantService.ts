import { apiRequest } from "./api";

/** POST /api/assistant/ask (FR-12). */
export const ASSISTANT_ENDPOINT = "/api/assistant/ask";

export type AssistantSource = "llm" | "fallback";

export interface AssistantAnswer {
  answer: string;
  source: AssistantSource;
  grounded: boolean;
  scanId: string;
}

interface ApiAssistantAnswer {
  answer?: unknown;
  source?: unknown;
  grounded?: unknown;
  scan_id?: unknown;
}

/**
 * Asks the assistant about one scan. Findings and scores never come from here:
 * the answer only reads the scan's evidence. The conversation is not stored.
 */
export async function askAssistant(
  scanId: string,
  question: string,
  language: "ro" | "en",
  signal?: AbortSignal,
): Promise<AssistantAnswer> {
  const raw = await apiRequest<ApiAssistantAnswer>(ASSISTANT_ENDPOINT, {
    method: "POST",
    signal,
    json: { scan_id: Number(scanId), question, language },
  });
  return {
    answer: typeof raw?.answer === "string" ? raw.answer : "",
    source: raw?.source === "llm" ? "llm" : "fallback",
    grounded: raw?.grounded === true,
    scanId: String(raw?.scan_id ?? scanId),
  };
}
