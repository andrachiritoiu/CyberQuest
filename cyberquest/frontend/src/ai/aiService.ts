import { apiRequest } from "../services/api";

export interface TutorChallenge {
  kind: "phishing" | "password" | "awareness" | "mission" | "message";
  id: string;
  title: string;
  scope?: string;
  publicText?: string;
}
export interface TutorMessage { role: "user" | "assistant"; text: string }
export const contextKey = (challenge?: TutorChallenge) => challenge
  ? JSON.stringify([challenge.kind, challenge.id, challenge.scope ?? "", challenge.publicText ?? ""]) : "global";
const descriptor = (challenge?: TutorChallenge) => challenge ? {
  kind: challenge.kind, id: challenge.id, scope: challenge.scope, public_text: challenge.publicText,
} : null;
export const tutorReply = (message: string, language: string, challenge?: TutorChallenge, signal?: AbortSignal) =>
  apiRequest<{ reply: string; context_id: string; turn: number }>("/api/ai/chat", {
    json: { message, language, challenge: descriptor(challenge) }, signal,
  });
export const clearTutor = (language: string, challenge?: TutorChallenge, signal?: AbortSignal) =>
  apiRequest<void>("/api/ai/clear", { json: { language, challenge: descriptor(challenge) }, signal });
