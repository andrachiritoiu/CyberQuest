import { apiRequest } from "./api";
import type { LocalizedText, LocalizedStepList } from "../types";

export interface PracticeEvaluation {
  correct: boolean;
  answer: string;
  explanation: LocalizedText;
  clues?: LocalizedStepList;
  indicators?: LocalizedStepList;
  recommendation?: LocalizedText;
}
export const evaluatePractice = (kind: "phishing" | "password" | "awareness", id: string, optionId: string) =>
  apiRequest<PracticeEvaluation>(`/api/practice/${kind}/${encodeURIComponent(id)}/attempt`, { json: { option_id: optionId } });
