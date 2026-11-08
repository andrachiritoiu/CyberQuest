package ro.cyberquest.app.scan;

import com.cyberquest.engine.NmapParseException;
import com.cyberquest.engine.NmapXmlParser;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import ro.cyberquest.engine.guard.GuardDecision;
import ro.cyberquest.engine.guard.NetworkContext;
import ro.cyberquest.engine.guard.ScopeGuard;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.attribute.PosixFilePermissions;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Stream;

/**
 * Runs Nmap only after ScopeGuard authorizes the target and confirmation.
 *
 * <p>TCP: top 1000 ports, service/version detection, {@code http-title}, and a
 * 100 packets/s cap. UDP: 53,123,161,1900,5353. The reports are merged
 * into one saved document. Timeouts and the output directory are configurable
 * through {@code cyberquest.nmap.*} properties.
 *
 * <p>Optional host discovery ({@code cyberquest.live.discovery-enabled}, default true): before the official
 * passes, an ARP-only {@code nmap -sn -PR} pass with more patient retries finds devices whose Wi-Fi power
 * saving answers ARP late. The TCP and UDP passes run unchanged on the whole target; a host that discovery
 * found but a pass missed is then scanned by the same pass with {@code -Pn}, only on that address (each
 * address is checked again by ScopeGuard). The result is the union of all hosts. A failed discovery or
 * supplementary pass never fails the scan: it becomes an address-free warning.
 */
@Component
public class ProcessNmapRunner implements NmapRunner {

    private static final Logger log = LoggerFactory.getLogger(ProcessNmapRunner.class);
    private static final DateTimeFormatter TIMESTAMP =
            DateTimeFormatter.ofPattern("yyyyMMdd'T'HHmmss'Z'").withZone(ZoneOffset.UTC);
    private static final String UDP_PORT_SPEC = "U:53,123,161,1900,5353";
    private static final int MAX_ERROR_OUTPUT = 500;

    private final ProcessRunner processRunner;
    private final NmapXmlMerger merger;
    private final String nmapBinary;
    private final long tcpTimeoutSeconds;
    private final long udpTimeoutSeconds;
    private final Path outputDirectory;
    /**
     * {@code --version-light} on the TCP pass (intensity 2, as already used for UDP). The version probes that
     * never get an answer (e.g. tcpwrapped phone ports) took most of a live scan; common banners such as
     * OpenSSH, vsftpd and Apache httpd are still identified. Set
     * {@code cyberquest.nmap.tcp-version-light=false} for the full default intensity.
     */
    private final boolean tcpVersionLight;
    private final boolean discoveryEnabled;
    private final long discoveryTimeoutSeconds;

    /** Without host discovery (previous behaviour). */
    public ProcessNmapRunner(ProcessRunner processRunner, NmapXmlMerger merger, String nmapBinary,
                             long tcpTimeoutSeconds, long udpTimeoutSeconds, String outputDirectory) {
        this(processRunner, merger, nmapBinary, tcpTimeoutSeconds, udpTimeoutSeconds, outputDirectory, true);
    }

    /** Without host discovery (previous behaviour). */
    public ProcessNmapRunner(ProcessRunner processRunner, NmapXmlMerger merger, String nmapBinary,
                             long tcpTimeoutSeconds, long udpTimeoutSeconds, String outputDirectory,
                             boolean tcpVersionLight) {
        this(processRunner, merger, nmapBinary, tcpTimeoutSeconds, udpTimeoutSeconds, outputDirectory,
                tcpVersionLight, false, 60);
    }

    @Autowired
    public ProcessNmapRunner(
            ProcessRunner processRunner,
            NmapXmlMerger merger,
            @Value("${cyberquest.nmap.binary:nmap}") String nmapBinary,
            @Value("${cyberquest.nmap.tcp-timeout-seconds:360}") long tcpTimeoutSeconds,
            @Value("${cyberquest.nmap.udp-timeout-seconds:180}") long udpTimeoutSeconds,
            @Value("${cyberquest.nmap.output-dir:data/live-scans}") String outputDirectory,
            @Value("${cyberquest.nmap.tcp-version-light:true}") boolean tcpVersionLight,
            @Value("${cyberquest.live.discovery-enabled:true}") boolean discoveryEnabled,
            @Value("${cyberquest.live.discovery-timeout-seconds:60}") long discoveryTimeoutSeconds) {
        if (discoveryTimeoutSeconds <= 0) {
            throw new IllegalArgumentException("The host discovery timeout must be positive.");
        }
        if (processRunner == null || merger == null) {
            throw new IllegalArgumentException("Nmap process runner and XML merger are required.");
        }
        if (nmapBinary == null || nmapBinary.isBlank()) {
            throw new IllegalArgumentException("The nmap binary must not be blank.");
        }
        if (tcpTimeoutSeconds <= 0 || udpTimeoutSeconds <= 0) {
            throw new IllegalArgumentException("Nmap timeouts must be positive.");
        }
        if (outputDirectory == null || outputDirectory.isBlank()) {
            throw new IllegalArgumentException("The Nmap output directory must not be blank.");
        }
        this.processRunner = processRunner;
        this.merger = merger;
        this.nmapBinary = nmapBinary;
        this.tcpTimeoutSeconds = tcpTimeoutSeconds;
        this.udpTimeoutSeconds = udpTimeoutSeconds;
        this.outputDirectory = Path.of(outputDirectory);
        this.tcpVersionLight = tcpVersionLight;
        this.discoveryEnabled = discoveryEnabled;
        this.discoveryTimeoutSeconds = discoveryTimeoutSeconds;
    }

    @Override
    public NmapScanResult scan(String target, NetworkContext context, boolean confirm) {
        GuardDecision decision = ScopeGuard.check(target, context, confirm);
        if (!decision.allowed()) {
            throw NmapScanException.denied(decision);
        }
        String normalizedTarget = decision.normalizedTarget();

        Path tempDirectory = null;
        Path mergedXml = null;
        try {
            Files.createDirectories(outputDirectory);
            harden(outputDirectory, "rwx------");
            tempDirectory = Files.createTempDirectory("cyberquest-nmap-");
            Path discoveryXml = tempDirectory.resolve("discovery.xml");
            Path tcpXml = tempDirectory.resolve("tcp.xml");
            Path udpXml = tempDirectory.resolve("udp.xml");
            mergedXml = outputDirectory.resolve(
                    "live-" + TIMESTAMP.format(Instant.now()) + "-" + UUID.randomUUID() + ".xml");

            List<String> warnings = new ArrayList<>();
            DiscoveryOutcome discovery = discover(normalizedTarget, context, confirm, discoveryXml, warnings);

            ProcessResult tcp = processRunner.run(
                    tcpCommand(List.of(normalizedTarget), tcpXml, false),
                    Duration.ofSeconds(tcpTimeoutSeconds));
            requireSuccess("TCP scan", tcp, tcpTimeoutSeconds);

            ProcessResult udp = processRunner.run(
                    udpCommand(List.of(normalizedTarget), udpXml, false),
                    Duration.ofSeconds(udpTimeoutSeconds));
            requireSuccess("UDP scan", udp, udpTimeoutSeconds);

            // TCP first: the merged document keeps the TCP run's nmaprun attributes, as before.
            List<Path> inputs = new ArrayList<>(List.of(tcpXml, udpXml));
            int added = 0;
            if (!discovery.hosts().isEmpty()) {
                Set<String> seenByPasses = new HashSet<>(upHosts(tcpXml));
                seenByPasses.addAll(upHosts(udpXml));
                added = (int) discovery.hosts().stream().filter(ip -> !seenByPasses.contains(ip)).count();
                supplement("TCP", discovery.hosts(), tcpXml, tempDirectory.resolve("tcp-discovered.xml"),
                        true, inputs, warnings);
                supplement("UDP", discovery.hosts(), udpXml, tempDirectory.resolve("udp-discovered.xml"),
                        false, inputs, warnings);
                if (discovery.mergeable()) {
                    // Keeps a discovered host (with its ARP MAC/vendor) even if its supplementary passes failed.
                    inputs.add(discoveryXml);
                }
            }

            merger.merge(inputs, mergedXml);
            harden(mergedXml, "rw-------");
            validateMergedXml(mergedXml);
            return new NmapScanResult(normalizedTarget, mergedXml, new NmapScanResult.Discovery(
                    discovery.status(), discovery.hosts().size(), added, warnings));
        } catch (NmapScanException e) {
            deleteQuietly(mergedXml);
            throw e;
        } catch (IOException e) {
            deleteQuietly(mergedXml);
            throw NmapScanException.failed(
                    "Could not store the live scan result: " + e.getMessage(), e);
        } catch (RuntimeException e) {
            deleteQuietly(mergedXml);
            throw NmapScanException.failed(
                    "Live scan failed unexpectedly: " + e.getMessage(), e);
        } finally {
            deleteTree(tempDirectory);
        }
    }

    /** Outcome of the discovery stage: up hosts (IPv4, sorted) and whether its XML may join the merge. */
    private record DiscoveryOutcome(String status, List<String> hosts, boolean mergeable) {
        static DiscoveryOutcome disabled() {
            return new DiscoveryOutcome("disabled", List.of(), false);
        }

        static DiscoveryOutcome failed() {
            return new DiscoveryOutcome("failed", List.of(), false);
        }
    }

    /**
     * ARP-only host discovery on the already validated target. Never throws: any problem becomes a warning
     * and the scan continues exactly as without discovery. Logs contain counts and reasons, no addresses.
     */
    private DiscoveryOutcome discover(String target, NetworkContext context, boolean confirm, Path xml,
                                      List<String> warnings) {
        if (!discoveryEnabled) {
            return DiscoveryOutcome.disabled();
        }
        try {
            ProcessResult result = processRunner.run(discoveryCommand(target, xml),
                    Duration.ofSeconds(discoveryTimeoutSeconds));
            if (result == null || !result.success() || !Files.exists(xml)) {
                String reason = result == null ? "no process result"
                        : result.timedOut() ? "timed out after " + discoveryTimeoutSeconds + " s"
                        : "exit code " + result.exitCode();
                return discoveryFailed(reason, warnings);
            }
            List<String> up = merger.upHostAddresses(xml);
            List<String> allowed = up.stream()
                    .filter(ip -> ScopeGuard.check(ip, context, confirm).allowed()).toList();
            if (allowed.size() != up.size()) {
                // Defence in depth: the discovery target was validated, so this should not happen.
                warnings.add("Host discovery reported " + (up.size() - allowed.size())
                        + " address(es) outside the validated scope; they were ignored.");
                log.warn("Host discovery: {} address(es) outside the validated scope were ignored",
                        up.size() - allowed.size());
                return new DiscoveryOutcome("ok", allowed, false);
            }
            log.info("Host discovery: {} host(s) answered ARP", allowed.size());
            return new DiscoveryOutcome("ok", allowed, true);
        } catch (RuntimeException e) {
            return discoveryFailed(e.getClass().getSimpleName(), warnings);
        }
    }

    private static DiscoveryOutcome discoveryFailed(String reason, List<String> warnings) {
        warnings.add("Host discovery did not complete (" + reason + "); the scan continued without it.");
        log.warn("Host discovery did not complete ({}); continuing with the TCP and UDP passes only", reason);
        return DiscoveryOutcome.failed();
    }

    /**
     * Runs one official pass with {@code -Pn} only on the discovered hosts that this pass did not report.
     * A failure keeps the scan going and becomes a warning.
     */
    private void supplement(String phase, List<String> discovered, Path passXml, Path extraXml, boolean tcp,
                            List<Path> inputs, List<String> warnings) {
        Set<String> found = new HashSet<>(upHosts(passXml));
        List<String> missing = discovered.stream().filter(ip -> !found.contains(ip)).toList();
        if (missing.isEmpty()) {
            return;
        }
        long timeout = tcp ? tcpTimeoutSeconds : udpTimeoutSeconds;
        try {
            ProcessResult result = processRunner.run(
                    tcp ? tcpCommand(missing, extraXml, true) : udpCommand(missing, extraXml, true),
                    Duration.ofSeconds(timeout));
            if (result != null && result.success() && Files.exists(extraXml)) {
                inputs.add(extraXml);
                return;
            }
            String reason = result == null ? "no process result"
                    : result.timedOut() ? "timed out" : "exit code " + result.exitCode();
            warnings.add(phase + " pass for " + missing.size()
                    + " host(s) found only by discovery did not complete (" + reason + ").");
            log.warn("{} pass for {} host(s) found only by discovery did not complete ({})",
                    phase, missing.size(), reason);
        } catch (RuntimeException e) {
            warnings.add(phase + " pass for " + missing.size()
                    + " host(s) found only by discovery did not complete (" + e.getClass().getSimpleName() + ").");
            log.warn("{} pass for {} host(s) found only by discovery failed ({})",
                    phase, missing.size(), e.getClass().getSimpleName());
        }
    }

    /** Up hosts of one pass; an unreadable report contributes nothing here (merge validates it later). */
    private List<String> upHosts(Path xml) {
        try {
            return Files.exists(xml) ? merger.upHostAddresses(xml) : List.of();
        } catch (RuntimeException e) {
            return List.of();
        }
    }

    /** Raw reports may contain real MACs/hostnames: owner-only, best effort. */
    private static void harden(Path path, String permissions) {
        try {
            if (Files.exists(path)) {
                Files.setPosixFilePermissions(path, PosixFilePermissions.fromString(permissions));
            }
        } catch (Exception ignored) {
            // Non-POSIX file systems keep their platform defaults.
        }
    }

    /**
     * ARP-only discovery: no ports are probed. More retries and longer RTT timeouts than the default let a
     * device in Wi-Fi power saving answer late; the rate stays below the brief's 100 packets/s guideline.
     */
    private List<String> discoveryCommand(String target, Path xml) {
        return List.of(
                nmapBinary,
                "-sn",
                "-PR",
                "-n",
                "--max-retries", "4",
                "--initial-rtt-timeout", "500ms",
                "--max-rtt-timeout", "2000ms",
                "--max-rate", "90",
                "-oX", xml.toString(),
                target);
    }

    /** Official TCP pass; {@code assumeUp} adds -Pn for hosts that only the discovery stage found. */
    private List<String> tcpCommand(List<String> targets, Path xml, boolean assumeUp) {
        List<String> command = new ArrayList<>(List.of(nmapBinary, "-sS", "-n", "-sV"));
        if (tcpVersionLight) {
            command.add("--version-light");
        }
        if (assumeUp) {
            command.add("-Pn");
        }
        command.addAll(List.of(
                "--top-ports", "1000",
                "--script", "http-title",
                "--max-rate", "100",
                "--max-retries", "2",
                "-oX", xml.toString()));
        command.addAll(targets);
        return List.copyOf(command);
    }

    /** Official UDP pass; {@code assumeUp} adds -Pn for hosts that only the discovery stage found. */
    private List<String> udpCommand(List<String> targets, Path xml, boolean assumeUp) {
        List<String> command = new ArrayList<>(List.of(nmapBinary, "-sU", "-n", "-sV", "--version-light"));
        if (assumeUp) {
            command.add("-Pn");
        }
        command.addAll(List.of(
                "-p", UDP_PORT_SPEC,
                "--max-rate", "100",
                "--max-retries", "1",
                "-oX", xml.toString()));
        command.addAll(targets);
        return List.copyOf(command);
    }

    private static void requireSuccess(String phase, ProcessResult result, long timeoutSeconds) {
        if (result == null) {
            throw NmapScanException.failed(phase + " returned no process result.", null);
        }
        if (result.success()) {
            // Fara Npcap, nmap pe Windows trece singur de la -sS la connect(). Nu acceptam o scanare cu
            // alt tip decat cel oficial: o raportam ca problema de permisiuni, cu mesaj clar.
            if (lower(result.output()).contains("resorting to connect() mode")) {
                throw NmapScanException.failed(NmapScanException.NMAP_PERMISSION,
                        phase + ": nmap could not use raw packets and switched to connect() mode. " + PERMISSION_HINT,
                        null);
            }
            return;
        }
        if (result.timedOut()) {
            throw NmapScanException.failed(
                    phase + " timed out after " + timeoutSeconds + " seconds.", null);
        }
        String output = result.output();
        if (output.length() > MAX_ERROR_OUTPUT) {
            output = output.substring(0, MAX_ERROR_OUTPUT) + "…";
        }
        String detail = phase + " failed with exit code " + result.exitCode()
                + (output.isBlank() ? "." : ": " + output);
        String code = classify(result);
        if (NmapScanException.NMAP_NOT_FOUND.equals(code)) {
            detail += " " + NOT_FOUND_HINT;
        } else if (NmapScanException.NMAP_PERMISSION.equals(code)) {
            detail += " " + PERMISSION_HINT;
        }
        throw NmapScanException.failed(code, detail, null);
    }

    static final String NOT_FOUND_HINT = "Install Nmap (https://nmap.org/download.html) or set "
            + "--cyberquest.nmap.binary to the full path of nmap / nmap.exe.";
    static final String PERMISSION_HINT = "Raw scans (-sS/-sU) need Npcap on Windows and an administrator "
            + "terminal (or root / cap_net_raw on Linux). The scan type was not changed.";

    /**
     * Codul unei scanari esuate, dupa iesirea procesului. Nu schimba niciodata comanda nmap.
     * <ul>
     *   <li>{@code NMAP_NOT_FOUND}: procesul nu a pornit (Java: "Cannot run program ... error=2").</li>
     *   <li>{@code NMAP_PERMISSION}: nmap nu are acces la pachete raw (root, Npcap, driver restrictionat).</li>
     *   <li>altfel {@code NMAP_FAILED}.</li>
     * </ul>
     */
    static String classify(ProcessResult result) {
        String out = lower(result.output());
        if (result.exitCode() == -1 && out.contains("cannot run program") && out.contains("error=2")) {
            return NmapScanException.NMAP_NOT_FOUND;
        }
        for (String marker : PERMISSION_MARKERS) {
            if (out.contains(marker)) {
                return NmapScanException.NMAP_PERMISSION;
            }
        }
        return NmapScanException.NMAP_FAILED;
    }

    /** Mesaje nmap / Npcap / libpcap pentru lipsa accesului la pachete raw (litere mici). */
    private static final List<String> PERMISSION_MARKERS = List.of(
            "requires root privileges",
            "operation not permitted",
            "pcap_open_live",
            "failed to open device",
            "npcap",
            "winpcap",
            "access is denied",
            "resorting to connect() mode");

    private static String lower(String s) {
        return s == null ? "" : s.toLowerCase(java.util.Locale.ROOT);
    }

    private static void validateMergedXml(Path mergedXml) {
        try {
            new NmapXmlParser().parse(mergedXml);
        } catch (NmapParseException e) {
            throw NmapScanException.failed(
                    "Merged Nmap XML is invalid: " + e.getMessage(), e);
        }
    }

    /** Removes the temporary directory and every report in it (discovery, passes, supplementary passes). */
    private static void deleteTree(Path directory) {
        if (directory == null || !Files.exists(directory)) {
            return;
        }
        try (Stream<Path> paths = Files.walk(directory)) {
            paths.sorted(Comparator.reverseOrder()).forEach(ProcessNmapRunner::deleteQuietly);
        } catch (IOException ignored) {
            // Temporary cleanup is best-effort.
        }
    }

    private static void deleteQuietly(Path path) {
        if (path == null) {
            return;
        }
        try {
            Files.deleteIfExists(path);
        } catch (IOException ignored) {
            // Temporary cleanup is best-effort.
        }
    }
}
