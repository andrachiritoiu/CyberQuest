package ro.cyberquest.agent;

import com.cyberquest.engine.Device;
import com.cyberquest.engine.NmapXmlParser;
import ro.cyberquest.engine.guard.GuardDecision;
import ro.cyberquest.engine.guard.NetworkContext;
import ro.cyberquest.engine.guard.ScopeGuard;
import java.net.URI;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.Semaphore;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * Executes one browser-requested scan on the agent host.
 *
 * <p>Order is mandatory: detect network (caller) -&gt; ScopeGuard -&gt; Nmap TCP
 * -&gt; Nmap UDP -&gt; backend import. ScopeGuard is the same engine class used by
 * the backend; the agent never bypasses it and never derives Nmap arguments
 * from raw request text (the normalized target is the only target passed).</p>
 */
public final class AgentScanService {
    public record Job(String requestId, String target, Boolean confirm) { }

    public record Outcome(String requestId, String status, Long scanId, String error) {
        public static Outcome failed(String id, String error) {
            return new Outcome(id, "FAILED", null, error);
        }
    }

    private final NmapService nmap;
    private final AgentUploader uploader;
    private final AgentHostnames hostnames;
    private final String teamName;
    private final List<String> allowlist;
    private final Path directory;
    private final Semaphore permit = new Semaphore(1);
    private final AtomicInteger attempted = new AtomicInteger();

    public AgentScanService(NmapService nmap, AgentUploader uploader, AgentHostnames hostnames,
                            String teamName, List<String> allowlist, Path directory) {
        this.nmap = nmap;
        this.uploader = uploader;
        this.hostnames = hostnames;
        this.teamName = teamName;
        this.allowlist = allowlist == null ? List.of() : List.copyOf(allowlist);
        this.directory = directory;
    }

    public Outcome run(Job job, AgentNetwork.Info network, URI backend, String credential) {
        String id = job == null ? null : job.requestId();
        Path tcp = null;
        Path udp = null;
        if (!permit.tryAcquire()) return Outcome.failed(id, "A scan is already running.");
        try {
            if (job == null || id == null || id.isBlank()) return Outcome.failed(id, "Invalid scan request.");
            if (attempted.incrementAndGet() > 10) {
                return Outcome.failed(id, "Session scan limit reached; restart the agent.");
            }
            String target = job.target() == null || job.target().isBlank()
                    ? (network == null ? null : network.subnet())
                    : job.target();
            if (target == null || target.isBlank()) {
                return Outcome.failed(id, "No target and no detected subnet. Connect to the authorized network first.");
            }
            NetworkContext context = new NetworkContext(
                    network == null ? null : network.subnet(),
                    network == null ? null : network.ssid(),
                    allowlist, teamName);
            GuardDecision decision = ScopeGuard.check(target, context, Boolean.TRUE.equals(job.confirm()));
            if (!decision.allowed()) {
                return Outcome.failed(id, decision.code().name() + ": " + decision.messageEn());
            }

            var status = nmap.status();
            if (!status.installed()) return Outcome.failed(id, status.message());

            Files.createDirectories(directory);
            SensitiveFiles.directory(directory);
            String scan = UUID.randomUUID().toString();
            tcp = directory.resolve("scan-" + scan + "-tcp.xml");
            udp = directory.resolve("scan-" + scan + "-udp.xml");

            var tcpResult = nmap.scanTcp(tcp, decision.normalizedTarget());
            SensitiveFiles.file(tcp);
            if (tcpResult.timedOut()) return Outcome.failed(id, "TCP scan timed out.");
            if (!Integer.valueOf(0).equals(tcpResult.exitCode())) {
                // Never forward raw diagnostics: they may contain hostnames or addresses.
                return Outcome.failed(id, "TCP scan failed (exit " + tcpResult.exitCode()
                        + "). Check that Nmap can run with the required privileges.");
            }
            var udpResult = nmap.scanUdp(udp, decision.normalizedTarget());
            SensitiveFiles.file(udp);
            if (udpResult.timedOut()) return Outcome.failed(id, "UDP scan timed out.");
            if (!Integer.valueOf(0).equals(udpResult.exitCode())) {
                return Outcome.failed(id, "UDP scan failed (exit " + udpResult.exitCode()
                        + "). Check that Nmap can run with the required privileges.");
            }
            if (!Files.isRegularFile(tcp) || !Files.isRegularFile(udp)) {
                return Outcome.failed(id, "Nmap did not produce both XML reports.");
            }

            Map<String, String> hints = hostnameHints(tcp, udp, network);
            long scanId = uploader.upload(backend, credential, tcp, udp, hints);
            return new Outcome(id, "DONE", scanId, null);
        } catch (Exception e) {
            return Outcome.failed(id, e.getMessage() == null ? "Scan failed." : e.getMessage());
        } finally {
            deleteQuietly(tcp);
            deleteQuietly(udp);
            permit.release();
        }
    }

    /** Resolve hints only for IPs that actually appear in the finished reports. */
    private Map<String, String> hostnameHints(Path tcp, Path udp, AgentNetwork.Info network) {
        Set<String> ips = new LinkedHashSet<>();
        for (Path report : List.of(tcp, udp)) {
            try {
                for (Device device : new NmapXmlParser().parse(report)) {
                    ips.add(device.ip());
                }
            } catch (Exception ignored) {
                // If a report cannot be parsed here, the backend will still validate
                // it; no hostname hints are sent for that report.
            }
        }
        return hostnames.resolve(List.copyOf(ips), network == null ? null : network.localIp());
    }

    private static void deleteQuietly(Path path) {
        if (path == null) return;
        try {
            Files.deleteIfExists(path);
        } catch (Exception ignored) {
            // Scan output may contain sensitive data; a failure to delete is not
            // fatal here, but the directory is private to the current user.
        }
    }
}
