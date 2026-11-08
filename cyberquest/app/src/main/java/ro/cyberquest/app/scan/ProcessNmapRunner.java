package ro.cyberquest.app.scan;

import com.cyberquest.engine.NmapParseException;
import com.cyberquest.engine.NmapXmlParser;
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
import java.util.List;
import java.util.UUID;

/**
 * Runs Nmap only after ScopeGuard authorizes the target and confirmation.
 *
 * <p>TCP: top 1000 ports, service/version detection, {@code http-title}, and a
 * 100 packets/s cap. UDP: 53,123,161,1900,5353. The two XML reports are merged
 * into one saved document. Timeouts and the output directory are configurable
 * through {@code cyberquest.nmap.*} properties.
 */
@Component
public class ProcessNmapRunner implements NmapRunner {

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

    public ProcessNmapRunner(ProcessRunner processRunner, NmapXmlMerger merger, String nmapBinary,
                             long tcpTimeoutSeconds, long udpTimeoutSeconds, String outputDirectory) {
        this(processRunner, merger, nmapBinary, tcpTimeoutSeconds, udpTimeoutSeconds, outputDirectory, true);
    }

    @Autowired
    public ProcessNmapRunner(
            ProcessRunner processRunner,
            NmapXmlMerger merger,
            @Value("${cyberquest.nmap.binary:nmap}") String nmapBinary,
            @Value("${cyberquest.nmap.tcp-timeout-seconds:360}") long tcpTimeoutSeconds,
            @Value("${cyberquest.nmap.udp-timeout-seconds:180}") long udpTimeoutSeconds,
            @Value("${cyberquest.nmap.output-dir:data/live-scans}") String outputDirectory,
            @Value("${cyberquest.nmap.tcp-version-light:true}") boolean tcpVersionLight) {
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
    }

    @Override
    public NmapScanResult scan(String target, NetworkContext context, boolean confirm) {
        GuardDecision decision = ScopeGuard.check(target, context, confirm);
        if (!decision.allowed()) {
            throw NmapScanException.denied(decision);
        }
        String normalizedTarget = decision.normalizedTarget();

        Path tempDirectory = null;
        Path tcpXml = null;
        Path udpXml = null;
        Path mergedXml = null;
        try {
            Files.createDirectories(outputDirectory);
            harden(outputDirectory, "rwx------");
            tempDirectory = Files.createTempDirectory("cyberquest-nmap-");
            tcpXml = tempDirectory.resolve("tcp.xml");
            udpXml = tempDirectory.resolve("udp.xml");
            mergedXml = outputDirectory.resolve(
                    "live-" + TIMESTAMP.format(Instant.now()) + "-" + UUID.randomUUID() + ".xml");

            ProcessResult tcp = processRunner.run(
                    tcpCommand(normalizedTarget, tcpXml),
                    Duration.ofSeconds(tcpTimeoutSeconds));
            requireSuccess("TCP scan", tcp, tcpTimeoutSeconds);

            ProcessResult udp = processRunner.run(
                    udpCommand(normalizedTarget, udpXml),
                    Duration.ofSeconds(udpTimeoutSeconds));
            requireSuccess("UDP scan", udp, udpTimeoutSeconds);

            merger.merge(List.of(tcpXml, udpXml), mergedXml);
            harden(mergedXml, "rw-------");
            validateMergedXml(mergedXml);
            return new NmapScanResult(normalizedTarget, mergedXml);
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
            deleteQuietly(tcpXml);
            deleteQuietly(udpXml);
            deleteQuietly(tempDirectory);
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

    private List<String> tcpCommand(String target, Path xml) {
        List<String> command = new ArrayList<>(List.of(nmapBinary, "-sS", "-n", "-sV"));
        if (tcpVersionLight) {
            command.add("--version-light");
        }
        command.addAll(List.of(
                "--top-ports", "1000",
                "--script", "http-title",
                "--max-rate", "100",
                "--max-retries", "2",
                "-oX", xml.toString(),
                target));
        return List.copyOf(command);
    }

    private List<String> udpCommand(String target, Path xml) {
        return List.of(
                nmapBinary,
                "-sU",
                "-n",
                "-sV",
                "--version-light",
                "-p", UDP_PORT_SPEC,
                "--max-rate", "100",
                "--max-retries", "1",
                "-oX", xml.toString(),
                target);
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
