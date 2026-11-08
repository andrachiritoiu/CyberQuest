package ro.cyberquest.agent;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.net.InetAddress;
import java.time.Duration;
import java.util.List;

/**
 * Detects the active IPv4 interface, address, subnet, gateway and Wi-Fi SSID
 * from the host that runs the agent. Nothing is hardcoded and no network
 * packets are sent. Linux (iproute2 + optional NetworkManager) only.
 */
public final class AgentNetwork {
    public record Info(String interfaceName, String localIp, String subnet, String gateway, String ssid) {
        public boolean hasSubnet() {
            return subnet != null && !subnet.isBlank();
        }
    }

    private static final Duration TIMEOUT = Duration.ofSeconds(3);
    private final ProcessRunner runner;
    private final ObjectMapper mapper = new ObjectMapper();

    public AgentNetwork(ProcessRunner runner) {
        this.runner = runner;
    }

    public Info detect() {
        try {
            JsonNode best = defaultRoute();
            if (best == null) return empty();
            String dev = text(best, "dev");
            String gateway = text(best, "gateway");
            if (dev == null) return empty();

            JsonNode addresses = json(List.of("ip", "-j", "addr", "show", "dev", dev));
            String ip = null;
            int prefix = -1;
            if (addresses != null && addresses.isArray()) {
                for (JsonNode iface : addresses) {
                    for (JsonNode a : iface.path("addr_info")) {
                        if (!"inet".equals(text(a, "family"))) continue;
                        int p = a.path("prefixlen").asInt(-1);
                        if (p < 0 || p > 32) continue;
                        boolean global = "global".equals(text(a, "scope"));
                        if (ip == null || global) {
                            ip = text(a, "local");
                            prefix = p;
                            if (global) break;
                        }
                    }
                }
            }
            String subnet = ip == null || prefix < 0 ? null : cidr(ip, prefix);
            return new Info(dev, ip, subnet, gateway, ssid());
        } catch (Exception e) {
            return empty();
        }
    }

    private JsonNode defaultRoute() throws Exception {
        JsonNode routes = json(List.of("ip", "-j", "route"));
        if (routes == null || !routes.isArray()) return null;
        JsonNode best = null;
        int bestMetric = Integer.MAX_VALUE;
        for (JsonNode r : routes) {
            String dst = text(r, "dst");
            if (!"default".equals(dst) && !"0.0.0.0/0".equals(dst)) continue;
            String dev = text(r, "dev");
            if (dev == null || ignored(dev)) continue;
            int metric = r.path("metric").asInt(0);
            if (best == null || metric < bestMetric) {
                best = r;
                bestMetric = metric;
            }
        }
        return best;
    }

    private String ssid() {
        try {
            ProcessRunner.Result result = runner.run(
                    List.of("nmcli", "-t", "-f", "ACTIVE,SSID", "dev", "wifi"), TIMEOUT);
            if (!ok(result)) return null;
            for (String line : result.diagnostics().split("\\R")) {
                if (line.startsWith("yes:")) {
                    String value = line.substring(4).trim();
                    return value.isEmpty() ? null : value;
                }
            }
            return null;
        } catch (Exception e) {
            return null;
        }
    }

    private JsonNode json(List<String> command) throws Exception {
        ProcessRunner.Result result = runner.run(command, TIMEOUT);
        if (!ok(result)) return null;
        String text = result.diagnostics().trim();
        int start = text.indexOf('[');
        int end = text.lastIndexOf(']');
        if (start < 0 || end < start) return null;
        return mapper.readTree(text.substring(start, end + 1));
    }

    private static boolean ok(ProcessRunner.Result result) {
        return result != null && !result.timedOut() && Integer.valueOf(0).equals(result.exitCode())
                && result.diagnostics() != null && !result.diagnostics().isBlank();
    }

    static boolean ignored(String dev) {
        return dev.equals("lo") || dev.startsWith("docker") || dev.startsWith("br-")
                || dev.startsWith("veth") || dev.startsWith("virbr") || dev.startsWith("tun")
                || dev.startsWith("tap") || dev.startsWith("p2p-") || dev.startsWith("wg")
                || dev.startsWith("tailscale") || dev.startsWith("zt");
    }

    static String cidr(String ip, int prefix) throws Exception {
        byte[] bytes = InetAddress.getByName(ip).getAddress();
        if (bytes.length != 4) return null;
        int value = ((bytes[0] & 0xff) << 24) | ((bytes[1] & 0xff) << 16)
                | ((bytes[2] & 0xff) << 8) | (bytes[3] & 0xff);
        int mask = prefix == 0 ? 0 : 0xffffffff << (32 - prefix);
        int network = value & mask;
        return ((network >>> 24) & 0xff) + "." + ((network >>> 16) & 0xff) + "."
                + ((network >>> 8) & 0xff) + "." + (network & 0xff) + "/" + prefix;
    }

    private static String text(JsonNode node, String key) {
        if (node == null || !node.has(key) || node.get(key).isNull()) return null;
        String value = node.get(key).asText().trim();
        return value.isEmpty() ? null : value;
    }

    private static Info empty() {
        return new Info(null, null, null, null, null);
    }
}
