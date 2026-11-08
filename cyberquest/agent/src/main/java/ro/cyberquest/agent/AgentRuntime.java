package ro.cyberquest.agent;

import ro.cyberquest.engine.guard.ScopeGuard;

import java.nio.file.Path;
import java.util.Arrays;
import java.util.List;

/** Builds the agent components from environment variables for CLI and Spring modes. */
public final class AgentRuntime {
    private AgentRuntime() { }

    public static AgentNetwork network(ProcessRunner runner) {
        return new AgentNetwork(runner);
    }

    public static AgentScanService scanService(ProcessRunner runner) {
        String executable = env("CYBERQUEST_NMAP_EXECUTABLE", "nmap");
        int timeout = intEnv("CYBERQUEST_AGENT_TIMEOUT_SECONDS", 120);
        int tcp = intEnv("CYBERQUEST_TCP_TIMEOUT_SECONDS", 360);
        int udp = intEnv("CYBERQUEST_UDP_TIMEOUT_SECONDS", 180);
        NmapService nmap = new NmapService(runner, executable, timeout, tcp, udp);
        // Aceeasi valoare implicita ca aplicatia (cyberquest.team-name): o singura sursa, in ScopeGuard.
        String team = env("CYBERQUEST_TEAM_NAME", ScopeGuard.DEFAULT_TEAM_NAME);
        List<String> allowlist = Arrays.stream(env("CYBERQUEST_SCAN_ALLOWLIST", "").split(","))
                .map(String::trim)
                .filter(value -> !value.isEmpty())
                .toList();
        Path directory = Path.of(env("CYBERQUEST_SCANS_DIRECTORY", "data/agent-scans"));
        return new AgentScanService(nmap, new AgentUploader.Http(), new AgentHostnames(runner),
                team, allowlist, directory);
    }

    private static String env(String key, String fallback) {
        String value = System.getenv(key);
        return value == null || value.isBlank() ? fallback : value.trim();
    }

    private static int intEnv(String key, int fallback) {
        try {
            return Integer.parseInt(env(key, Integer.toString(fallback)));
        } catch (NumberFormatException e) {
            return fallback;
        }
    }
}
