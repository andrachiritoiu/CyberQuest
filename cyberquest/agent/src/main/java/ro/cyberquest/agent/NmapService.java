package ro.cyberquest.agent;

import java.io.IOException;
import java.nio.file.Path;
import java.time.Duration;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class NmapService {
    public record Status(boolean installed, String version, String message) { }

    private final ProcessRunner runner;
    private final String executable;
    private final Duration timeout;
    private final Duration tcpTimeout;
    private final Duration udpTimeout;

    /** Legacy constructor: one timeout for the loopback self-scan. */
    @org.springframework.beans.factory.annotation.Autowired
    public NmapService(ProcessRunner runner,
                       @Value("${agent.nmap-executable:nmap}") String executable,
                       @Value("${agent.timeout-seconds:120}") int seconds) {
        this(runner, executable, seconds, 360, 180);
    }

    public NmapService(ProcessRunner runner, String executable, int seconds, int tcpSeconds, int udpSeconds) {
        if (executable.isBlank() || seconds < 1 || seconds > 300) {
            throw new IllegalArgumentException("Nmap executable is required; timeout must be 1-300 seconds.");
        }
        if (tcpSeconds < 1 || tcpSeconds > 600 || udpSeconds < 1 || udpSeconds > 600) {
            throw new IllegalArgumentException("TCP/UDP timeouts must be 1-600 seconds.");
        }
        this.runner = runner;
        this.executable = executable;
        this.timeout = Duration.ofSeconds(seconds);
        this.tcpTimeout = Duration.ofSeconds(tcpSeconds);
        this.udpTimeout = Duration.ofSeconds(udpSeconds);
    }

    public Status status() {
        try {
            var result = runner.run(List.of(executable, "--version"), Duration.ofSeconds(5));
            String firstLine = result.diagnostics().lines().filter(s -> s.startsWith("Nmap version ")).findFirst().orElse(null);
            if (!result.timedOut() && Integer.valueOf(0).equals(result.exitCode()) && firstLine != null) {
                return new Status(true, firstLine, null);
            }
            return new Status(false, null, "Nmap version check failed or timed out.");
        } catch (IOException e) {
            return new Status(false, null, "Install Nmap from https://nmap.org/download.html and add it to PATH, or set CYBERQUEST_NMAP_EXECUTABLE to nmap.exe.");
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return new Status(false, null, "Nmap availability check interrupted.");
        }
    }

    /**
     * Legacy loopback self-scan. Kept unchanged so the existing local API and
     * tests keep their documented behavior; LAN scans use scanTcp/scanUdp.
     */
    public ProcessRunner.Result scan(Path xml) throws IOException, InterruptedException {
        return runner.run(List.of(executable, "--unprivileged", "-sT", "-sV", "--version-light",
                "-n", "-Pn", "--top-ports", "100", "--script", "http-title",
                "--script-timeout", "10s", "--max-retries", "1",
                "--no-stylesheet", "-oX", xml.toString(), "127.0.0.1"), timeout);
    }

    /** Top-1000 TCP ports with service/version and the http-title probe. */
    public ProcessRunner.Result scanTcp(Path xml, String target) throws IOException, InterruptedException {
        return runner.run(List.of(executable, "-sS", "-n", "-sV", "--top-ports", "1000",
                "--script", "http-title", "--max-rate", "100", "--max-retries", "2",
                "--no-stylesheet", "-oX", xml.toString(), target), tcpTimeout);
    }

    /** The five required UDP ports, with light version probes. */
    public ProcessRunner.Result scanUdp(Path xml, String target) throws IOException, InterruptedException {
        return runner.run(List.of(executable, "-sU", "-n", "-sV", "--version-light",
                "-p", "U:53,123,161,1900,5353", "--max-rate", "100", "--max-retries", "1",
                "--no-stylesheet", "-oX", xml.toString(), target), udpTimeout);
    }
}
