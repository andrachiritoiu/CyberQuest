import { apiRequest } from "./api";

export interface AgentState {
  status: "NOT_CONNECTED" | "WAITING" | "CLAIMED" | "CONFIRMED" | "CONNECTED" | "DISCONNECTED" | "EXPIRED";
  agent_id: string | null;
  agent_name: string | null;
  claim_id: string | null;
  expires_at: string | null;
}
export interface PairingCode { code: string; expires_at: string }
export const agentStatus = (signal?: AbortSignal) => apiRequest<AgentState>("/api/local-agent/status", { signal });
export const generateAgentCode = () => apiRequest<PairingCode>("/api/local-agent/pairing", { json: {} });
export const confirmAgent = (claimId: string) => apiRequest<AgentState>("/api/local-agent/pairing/confirm", { json: { claim_id: claimId } });
export const disconnectAgent = () => apiRequest<void>("/api/local-agent/disconnect", { json: {} });

export async function downloadAgent(): Promise<void> {
  const blob = await apiRequest<Blob>("/api/local-agent/download", { responseType: "blob", headers: { Accept: "application/zip" } });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url; link.download = "cyberquest-agent.zip"; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
