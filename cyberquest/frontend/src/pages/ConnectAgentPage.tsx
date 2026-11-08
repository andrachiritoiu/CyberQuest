import { useEffect, useRef, useState } from "react";
import { Copy, Download, ExternalLink, Play, Plug, RefreshCw } from "lucide-react";
import { Link } from "react-router-dom";
import { PageHeader } from "../components/common/PageHeader";
import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import { useTranslation } from "../hooks/useTranslation";
import { localizedApiMessage } from "../services/api";
import { agentStatus, generateAgentCode, confirmAgent, disconnectAgent, downloadAgent, requestAgentScan, type AgentState, type PairingCode } from "../services/localAgentService";

const words = {
  en: {
    title: "Connect Agent", management: "Management",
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
    scanTitle: "Scan this network",
    scanHint: "The agent runs on this computer. ScopeGuard accepts only the authorized team hotspot, the active subnet, and explicit confirmation.",
    target: "Target (IPv4 or CIDR)", authorize: "I confirm I am authorized to scan this network.",
    scan: "Scan this network", scanPending: "Waiting for the agent…",
    scanRunning: "Scanning… this can take several minutes.",
    scanDone: "Scan complete.", scanFailed: "Scan failed", openScan: "Open results",
    linuxOnly: "Agent-side network scanning is supported on Linux (Ubuntu) in this build.",
  },
  ro: {
    title: "Conectează agentul", management: "Administrare",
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
    scanTitle: "Scanează această rețea",
    scanHint: "Agentul rulează pe acest calculator. ScopeGuard acceptă doar hotspotul echipei, subrețeaua activă și confirmarea explicită.",
    target: "Țintă (IPv4 sau CIDR)", authorize: "Confirm că sunt autorizat să scanez această rețea.",
    scan: "Scanează această rețea", scanPending: "Se așteaptă agentul…",
    scanRunning: "Se scanează… poate dura câteva minute.",
    scanDone: "Scanare finalizată.", scanFailed: "Scanarea a eșuat", openScan: "Deschide rezultatele",
    linuxOnly: "Scanarea din agent este disponibilă pe Linux (Ubuntu) în această versiune.",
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
  const [target, setTarget] = useState("");
  const [authorized, setAuthorized] = useState(false);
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

  useEffect(() => {
    const subnet = state?.network?.subnet;
    if (!target && subnet) setTarget(subnet);
  }, [state?.network?.subnet, target]);

  const action = async (fn: () => Promise<void>) => {
    epoch.current += 1; mutation.current = true; setBusy(true); setError(null);
    try { await fn(); }
    catch (cause) { setError(localizedApiMessage(cause, language) ?? w.error); }
    finally { mutation.current = false; setBusy(false); }
  };
  const seconds = code ? Math.max(0, Math.ceil((Date.parse(code.expires_at) - now) / 1000)) : 0;
  const connected = state?.status === "CONNECTED";
  const paired = connected || state?.status === "DISCONNECTED";
  const scan = state?.scan ?? null;
  const scanBusy = scan?.status === "PENDING" || scan?.status === "RUNNING";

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
        <div className="space-y-3 border-t border-line pt-4">
          <h3 className="font-semibold text-white">{w.scanTitle}</h3>
          <p className="text-sm text-ink-400">{w.scanHint}</p>
          <label className="block text-sm">
            <span className="text-ink-500">{w.target}</span>
            <input value={target} onChange={(e) => setTarget(e.target.value)} disabled={scanBusy}
              className="mt-1 w-full rounded-lg border border-line bg-night-900 px-3 py-2 font-mono text-sm" />
          </label>
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" checked={authorized} onChange={(e) => setAuthorized(e.target.checked)} disabled={scanBusy} />
            <span>{w.authorize}</span>
          </label>
          <Button disabled={busy || scanBusy || !authorized || !target.trim()}
            onClick={() => void action(async () => { await requestAgentScan(target.trim(), true); setAuthorized(false); setState(await agentStatus()); })}>
            <Play />{w.scan}
          </Button>
          {scan?.status === "PENDING" && <p aria-live="polite" className="text-sm text-ink-300">{w.scanPending}</p>}
          {scan?.status === "RUNNING" && <p aria-live="polite" className="text-sm text-aqua-300">{w.scanRunning}</p>}
          {scan?.status === "DONE" && scan.scan_id != null && <p className="text-sm text-mint-400">
            {w.scanDone} <Link className="inline-flex items-center gap-1 underline" to={`/scan/${scan.scan_id}`}>{w.openScan} <ExternalLink className="size-3" /></Link>
          </p>}
          {scan?.status === "FAILED" && <p role="alert" className="text-sm text-red-400">{w.scanFailed}: {scan.error}</p>}
        </div>
        <p className="text-xs text-ink-500">{w.linuxOnly}</p>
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
  </div>;
}
