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

    @Autowired
    public ProcessNmapRunner(
            ProcessRunner processRunner,
            NmapXmlMerger merger,
            @Value("${cyberquest.nmap.binary:nmap}") String nmapBinary,
            @Value("${cyberquest.nmap.tcp-timeout-seconds:360}") long tcpTimeoutSeconds,
            @Value("${cyberquest.nmap.udp-timeout-seconds:180}") long udpTimeoutSeconds,
            @Value("${cyberquest.nmap.output-dir:data/live-scans}") String outputDirectory) {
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
        return List.of(
                nmapBinary,
                "-sS",
                "-n",
                "-sV",
                "--top-ports", "1000",
                "--script", "http-title",
                "--max-rate", "100",
                "--max-retries", "2",
                "-oX", xml.toString(),
                target);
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
        throw NmapScanException.failed(
                phase + " failed with exit code " + result.exitCode()
                        + (output.isBlank() ? "." : ": " + output),
                null);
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
