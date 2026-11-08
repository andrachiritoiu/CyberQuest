import { useEffect, useRef, useState } from "react";
import { Copy, Download, Plug, RefreshCw } from "lucide-react";
import { AssistantChat } from "../components/assistant/AssistantChat";
import { PageHeader } from "../components/common/PageHeader";
import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import { useTranslation } from "../hooks/useTranslation";
import { localizedApiMessage } from "../services/api";
import { agentStatus, generateAgentCode, confirmAgent, disconnectAgent, downloadAgent, type AgentState, type PairingCode } from "../services/localAgentService";

const words = {
  en: {
    title: "Connect Agent", management: "Workspace",
    description: "Connect your local CyberQuest agent to this computer to scan your authorized network.",
    download: "Download Agent", generate: "Generate Code", regenerate: "Generate New Code",
    copy: "Copy Code", copied: "Copied", confirm: "Confirm this agent", disconnect: "Disconnect Agent",
    loading: "Loading…", error: "Could not reach the backend or complete this action. Retry or check the backend and agent build.",
    local: "Local demo only. Pairing connects this computer, not a user account. Do not expose the backend publicly.",
    setup: "Extract the ZIP. Java 21+ and a separate Nmap installation are required for scanning. In the extracted folder run:",
    command: "java -jar cyberquest-agent.jar pair",
    instructions: "Enter the code when prompted. Check the agent name below, then confirm in this browser. Keep the CLI window open for heartbeats.",
    pending: "An agent requested a connection. Approve only the CLI you just started; the name is supplied by the claimant.",
    countdown: "Code expires in", expired: "This code has expired. Generate a new code.",
    success: "Agent connected successfully", name: "Agent", status: "Agent status",
    states: { NOT_CONNECTED: "Not connected", WAITING: "Waiting for agent", CLAIMED: "Waiting for your confirmation", CONFIRMED: "Waiting for agent acknowledgment", CONNECTED: "Connected", DISCONNECTED: "Agent disconnected", EXPIRED: "Expired" },
    network: "Detected network", interface: "Interface", ip: "Local IP", subnet: "Subnet", gateway: "Gateway", ssid: "Wi-Fi network",
  },
  ro: {
    title: "Conectează agentul", management: "Spațiu de lucru",
    description: "Conectează agentul local CyberQuest la acest calculator pentru a scana rețeaua autorizată.",
    download: "Descarcă agentul", generate: "Generează cod", regenerate: "Generează un cod nou",
    copy: "Copiază codul", copied: "Copiat", confirm: "Confirmă acest agent", disconnect: "Deconectează agentul",
    loading: "Se încarcă…", error: "Serverul nu este disponibil sau acțiunea a eșuat. Reîncearcă și verifică serverul și distribuția agentului.",
    local: "Doar pentru demonstrația locală. Asocierea leagă acest calculator, nu un cont de utilizator. Nu expune serverul public.",
    setup: "Dezarhivează ZIP-ul. Scanarea necesită Java 21+ și Nmap instalat separat. În folderul extras rulează:",
    command: "java -jar cyberquest-agent.jar pair",
    instructions: "Introdu codul când este cerut. Verifică numele agentului de mai jos, apoi confirmă în browser. Păstrează fereastra CLI deschisă pentru semnalele de prezență.",
    pending: "Un agent a cerut conectarea. Aprobă doar CLI-ul pe care tocmai l-ai pornit; numele este declarat de solicitant.",
    countdown: "Codul expiră în", expired: "Codul a expirat. Generează un cod nou.",
    success: "Agent conectat cu succes", name: "Agent", status: "Starea agentului",
    states: { NOT_CONNECTED: "Neconectat", WAITING: "Se așteaptă agentul", CLAIMED: "Se așteaptă confirmarea ta", CONFIRMED: "Se așteaptă confirmarea agentului", CONNECTED: "Conectat", DISCONNECTED: "Agent deconectat", EXPIRED: "Expirat" },
    network: "Rețea detectată", interface: "Interfață", ip: "IP local", subnet: "Subrețea", gateway: "Gateway", ssid: "Rețea Wi-Fi",
  },
};

export function ConnectAgentPage() {
  const { language } = useTranslation();
  const w = words[language];
  const [state, setState] = useState<AgentState | null>(null);
  const [code, setCode] = useState<PairingCode | null>(null);
  const [now, setNow] = useState(Date.now());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const mutation = useRef(false);
  const epoch = useRef(0);

  useEffect(() => {
    let alive = true;
    const controller = new AbortController();
    const poll = async () => {
      if (mutation.current) return;
      const requestedEpoch = epoch.current;
      try {
        const result = await agentStatus(controller.signal);
        if (alive && !mutation.current && requestedEpoch === epoch.current) {
          setState(result); setError(null);
          if (!["WAITING"].includes(result.status)) setCode(null);
        }
      } catch {
        if (alive && !controller.signal.aborted && requestedEpoch === epoch.current) { setError(w.error); setState(null); }
      }
    };
    void poll();
    const timer = setInterval(() => void poll(), 2500);
    const tick = setInterval(() => setNow(Date.now()), 1000);
    return () => { alive = false; controller.abort(); clearInterval(timer); clearInterval(tick); };
  }, [w.error]);

  const action = async (fn: () => Promise<void>) => {
    epoch.current += 1; mutation.current = true; setBusy(true); setError(null);
    try { await fn(); }
    catch (cause) { setError(localizedApiMessage(cause, language) ?? w.error); }
    finally { mutation.current = false; setBusy(false); }
  };
  const seconds = code ? Math.max(0, Math.ceil((Date.parse(code.expires_at) - now) / 1000)) : 0;
  const connected = state?.status === "CONNECTED";
  const paired = connected || state?.status === "DISCONNECTED";

  return <div className="space-y-6">
    <PageHeader eyebrow={w.management} title={w.title} description={w.description} icon={Plug} />
    <Card className="space-y-5 p-6">
      <p className="text-sm text-ink-400">{w.local}</p>
      <div aria-live="polite">
        <p>{w.status}: <strong>{state ? w.states[state.status] : error ? "Error" : w.loading}</strong></p>
        {connected && <p className="mt-2 text-mint-400">{w.success}</p>}
        {state?.agent_id && <p className="mt-2 break-all">{w.name}: {state.agent_name} · {state.agent_id}</p>}
      </div>
      {error && <p role="alert" className="text-red-400">{error}</p>}
      <div className="flex flex-wrap gap-3">
        <Button variant="secondary" disabled={busy} onClick={() => void action(downloadAgent)}><Download />{w.download}</Button>
        {!paired && <Button disabled={busy} onClick={() => void action(async () => {
          const generated = await generateAgentCode();
          setCode(generated); setCopied(false); setNow(Date.now());
          setState({ status: "WAITING", agent_id: null, agent_name: null, claim_id: null, expires_at: generated.expires_at, network: null, scan: null });
        })}><RefreshCw />{busy ? w.loading : code ? w.regenerate : w.generate}</Button>}
        {paired && <Button variant="outline" disabled={busy} onClick={() => void action(async () => { await disconnectAgent(); setCode(null); setState(await agentStatus()); })}>{w.disconnect}</Button>}
      </div>
      {connected && state?.network && <div className="space-y-4 rounded-xl border border-line p-5">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-white">{w.network}</h2>
          <dl className="mt-3 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
            <div><dt className="text-ink-500">{w.interface}</dt><dd className="font-mono">{state.network.interface_name ?? "—"}</dd></div>
            <div><dt className="text-ink-500">{w.ip}</dt><dd className="font-mono">{state.network.local_ip ?? "—"}</dd></div>
            <div><dt className="text-ink-500">{w.subnet}</dt><dd className="font-mono">{state.network.subnet ?? "—"}</dd></div>
            <div><dt className="text-ink-500">{w.gateway}</dt><dd className="font-mono">{state.network.gateway ?? "—"}</dd></div>
            <div><dt className="text-ink-500">{w.ssid}</dt><dd>{state.network.ssid ?? "—"}</dd></div>
          </dl>
        </div>
      </div>}
      {code && seconds > 0 && state?.status === "WAITING" && <div className="rounded-xl border border-line p-5">
        <p className="select-all font-mono text-4xl tracking-widest" aria-label="Pairing code">{code.code}</p>
        <p className="my-3">{w.countdown} {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}</p>
        <Button variant="outline" onClick={() => void action(async () => { await navigator.clipboard.writeText(code.code); setCopied(true); })}><Copy />{copied ? w.copied : w.copy}</Button>
      </div>}
      {(state?.status === "EXPIRED" || (code && seconds === 0)) && <p role="status">{w.expired}</p>}
      {state?.status === "CLAIMED" && state.claim_id && <div className="space-y-3 rounded-xl border border-aqua-400/40 p-5">
        <p>{w.pending}</p>
        <Button disabled={busy} onClick={() => void action(async () => { setState(await confirmAgent(state.claim_id!)); setCode(null); })}>{w.confirm}</Button>
      </div>}
      <div className="space-y-3 text-sm text-ink-300">
        <p>{w.setup}</p><pre className="overflow-x-auto rounded-lg bg-night-900 p-3">{w.command}</pre>
        <p>{w.instructions}</p>
      </div>
    </Card>
    <AssistantChat />
  </div>;
}
