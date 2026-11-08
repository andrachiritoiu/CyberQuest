package ro.cyberquest.agent;

import java.time.Duration;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.concurrent.Callable;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

/**
 * Bounded hostname hints for devices the agent actually discovered.
 *
 * <p>Only RFC1918 IPv4 addresses from the finished scan are considered, so no
 * public name is ever looked up. The OS resolver is queried with a one-second
 * per-address timeout and an overall cap; {@code getent hosts} also uses
 * nss-mdns/Avahi when installed, so {@code .local} names can resolve without a
 * new dependency. The scanner's own O.S. hostname is associated only with the
 * scanner's own local IP. No packet capture, ARP probing, or spoofing.</p>
 */
public final class AgentHostnames {
    private static final Duration LOOKUP_TIMEOUT = Duration.ofSeconds(1);
    private static final Duration OVERALL_TIMEOUT = Duration.ofSeconds(8);
    private static final int MAX_LOOKUPS = 64;

    private final ProcessRunner runner;

    public AgentHostnames(ProcessRunner runner) {
        this.runner = runner;
    }

    public Map<String, String> resolve(List<String> ips, String scannerIp) {
        Map<String, String> result = new LinkedHashMap<>();
        if (ips == null || ips.isEmpty()) return result;

        LinkedHashSet<String> candidates = new LinkedHashSet<>();
        for (String ip : ips) {
            if (isPrivateIpv4(ip)) candidates.add(ip);
        }
        if (candidates.isEmpty()) return result;

        String scannerName = clean(scannerHostname());
        if (scannerIp != null && candidates.contains(scannerIp) && scannerName != null) {
            result.put(scannerIp, scannerName);
        }

        List<String> pending = candidates.stream()
                .filter(ip -> !result.containsKey(ip))
                .limit(MAX_LOOKUPS)
                .toList();
        if (pending.isEmpty()) return result;

        List<Callable<Map.Entry<String, String>>> tasks = new ArrayList<>();
        for (String ip : pending) {
            tasks.add(() -> {
                String name = lookup(ip);
                return name == null ? null : Map.entry(ip, name);
            });
        }
        try (var executor = Executors.newVirtualThreadPerTaskExecutor()) {
            for (var future : executor.invokeAll(tasks, OVERALL_TIMEOUT.toMillis(), TimeUnit.MILLISECONDS)) {
                if (future.isCancelled()) continue;
                try {
                    var entry = future.get();
                    if (entry != null) result.putIfAbsent(entry.getKey(), entry.getValue());
                } catch (Exception ignored) {
                    // A failed lookup simply yields no hint.
                }
            }
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
        return result;
    }

    private String scannerHostname() {
        try {
            ProcessRunner.Result result = runner.run(List.of("hostname"), LOOKUP_TIMEOUT);
            if (!ok(result)) return null;
            for (String line : result.diagnostics().split("\\R")) {
                String name = clean(line);
                if (name != null) return name;
            }
            return null;
        } catch (Exception e) {
            return null;
        }
    }

    private String lookup(String ip) {
        try {
            ProcessRunner.Result result = runner.run(List.of("getent", "hosts", ip), LOOKUP_TIMEOUT);
            if (!ok(result)) return null;
            for (String line : result.diagnostics().split("\\R")) {
                String[] parts = line.trim().split("\\s+");
                if (parts.length >= 2 && parts[0].equals(ip)) {
                    String name = clean(parts[1]);
                    if (name != null && !name.equals(ip)) return name;
                }
            }
            return null;
        } catch (Exception e) {
            return null;
        }
    }

    private static boolean ok(ProcessRunner.Result result) {
        return result != null && !result.timedOut() && Integer.valueOf(0).equals(result.exitCode())
                && result.diagnostics() != null && !result.diagnostics().isBlank();
    }

    /** RFC1918 only; public, reserved, link-local and IPv6 are never resolved. */
    static boolean isPrivateIpv4(String ip) {
        if (ip == null) return false;
        String[] parts = ip.split("\\.", -1);
        if (parts.length != 4) return false;
        int[] octets = new int[4];
        for (int i = 0; i < 4; i++) {
            if (parts[i].isEmpty() || parts[i].length() > 3) return false;
            try {
                octets[i] = Integer.parseInt(parts[i]);
            } catch (NumberFormatException e) {
                return false;
            }
            if (octets[i] < 0 || octets[i] > 255) return false;
        }
        return octets[0] == 10
                || (octets[0] == 172 && octets[1] >= 16 && octets[1] <= 31)
                || (octets[0] == 192 && octets[1] == 168);
    }

    /** ASCII host validation: no IP literals, HTML, spaces, control chars or overlong names. */
    static String clean(String raw) {
        if (raw == null) return null;
        String value = raw.trim();
        while (value.endsWith(".")) value = value.substring(0, value.length() - 1);
        if (value.isEmpty() || value.length() > 253) return null;
        if (value.matches("\\d{1,3}(\\.\\d{1,3}){3}")) return null;
        if (!value.matches("[A-Za-z0-9](?:[A-Za-z0-9._-]{0,252})")) return null;
        return value;
    }
}
