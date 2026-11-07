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

    public NmapService(ProcessRunner runner,
                       @Value("${agent.nmap-executable:nmap}") String executable,
                       @Value("${agent.timeout-seconds:120}") int seconds) {
        if (executable.isBlank() || seconds < 1 || seconds > 300) {
            throw new IllegalArgumentException("Nmap executable is required; timeout must be 1-300 seconds.");
        }
        this.runner = runner;
        this.executable = executable;
        this.timeout = Duration.ofSeconds(seconds);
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

    public ProcessRunner.Result scan(Path xml) throws IOException, InterruptedException {
        // Fixed single loopback target; no request-supplied flags or shell.
        return runner.run(List.of(executable, "--unprivileged", "-sT", "-sV", "--version-light",
                "-n", "-Pn", "--top-ports", "100", "--script", "http-title",
                "--script-timeout", "10s", "--max-retries", "1",
                "--no-stylesheet", "-oX", xml.toString(), "127.0.0.1"), timeout);
    }
}
