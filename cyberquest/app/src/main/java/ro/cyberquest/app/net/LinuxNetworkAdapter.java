package ro.cyberquest.app.net;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.UnknownHostException;
import java.nio.ByteBuffer;
import java.util.List;

/**
 * Linux implementation of {@link NetworkAdapter}.
 *
 * <p>Because Spring must choose between this, the Windows adapter (C8) and the
 * mock adapter, it is active only with {@code cyberquest.network.adapter=linux}.
 *
 * <p>Data sources:
 * <ul>
 *   <li>{@code ip -j route} — active interface and default gateway</li>
 *   <li>{@code ip -j addr show dev <iface>} — IPv4 address and prefix</li>
 *   <li>{@code nmcli -t -f IN-USE,SSID,DEVICE dev wifi} — connected Wi-Fi SSID</li>
 * </ul>
 *
 * <p>Any missing value is left null; ScopeGuard then blocks the live scan.
 * Docker bridges, veth pairs and loopback are ignored when choosing the route.
 */
@Component
@ConditionalOnProperty(name = "cyberquest.network.adapter", havingValue = "linux")
public class LinuxNetworkAdapter implements NetworkAdapter {

    private static final ObjectMapper JSON = new ObjectMapper();
    private static final List<String> ROUTE_COMMAND = List.of("ip", "-j", "route");
    private static final List<String> NMCLI_WIFI_COMMAND =
            List.of("nmcli", "-t", "-f", "IN-USE,SSID,DEVICE", "dev", "wifi");

    private final CommandRunner runner;

    public LinuxNetworkAdapter() {
        this(new ProcessCommandRunner());
    }

    LinuxNetworkAdapter(CommandRunner runner) {
        this.runner = runner;
    }

    @Override
    public NetworkInfo detect() {
        Route route = defaultRoute();
        if (route == null) {
            return empty();
        }

        Address address = ipv4Address(route.interfaceName());
        String localIp = address == null ? null : address.localIp();
        String subnet = address == null ? null : networkCidr(address.localIp(), address.prefixLength());
        String ssid = connectedSsid(route.interfaceName());

        return NetworkInfo.of(route.interfaceName(), localIp, subnet, route.gateway(), ssid);
    }

    private Route defaultRoute() {
        CommandResult result = runner.run(ROUTE_COMMAND);
        if (!result.success()) {
            return null;
        }
        JsonNode root = parse(result.stdout());
        if (root == null || !root.isArray()) {
            return null;
        }

        Route best = null;
        int bestMetric = Integer.MAX_VALUE;
        for (JsonNode node : root) {
            String destination = text(node, "dst");
            String device = text(node, "dev");
            if (!isDefaultRoute(destination) || ignoredInterface(device)) {
                continue;
            }
            int metric = node.has("metric") ? node.get("metric").asInt(0) : 0;
            if (best == null || metric < bestMetric) {
                best = new Route(device, text(node, "gateway"));
                bestMetric = metric;
            }
        }
        return best;
    }

    private Address ipv4Address(String interfaceName) {
        CommandResult result = runner.run(List.of("ip", "-j", "addr", "show", "dev", interfaceName));
        if (!result.success()) {
            return null;
        }
        JsonNode root = parse(result.stdout());
        if (root == null || !root.isArray()) {
            return null;
        }

        for (JsonNode interfaceNode : root) {
            if (!interfaceName.equals(text(interfaceNode, "ifname"))) {
                continue;
            }
            if ("DOWN".equalsIgnoreCase(text(interfaceNode, "operstate"))) {
                return null;
            }

            Address fallback = null;
            for (JsonNode address : interfaceNode.path("addr_info")) {
                if (!"inet".equals(text(address, "family"))) {
                    continue;
                }
                String local = text(address, "local");
                int prefixLength = address.path("prefixlen").asInt(-1);
                if (local == null || prefixLength < 0 || prefixLength > 32) {
                    continue;
                }
                Address candidate = new Address(local, prefixLength);
                if ("global".equals(text(address, "scope"))) {
                    return candidate;
                }
                if (fallback == null) {
                    fallback = candidate;
                }
            }
            return fallback;
        }
        return null;
    }

    private String connectedSsid(String interfaceName) {
        CommandResult result = runner.run(NMCLI_WIFI_COMMAND);
        if (!result.success()) {
            return null;
        }

        for (String line : result.stdout().split("\\R")) {
            int firstColon = line.indexOf(':');
            int lastColon = line.lastIndexOf(':');
            if (firstColon < 0 || lastColon <= firstColon) {
                continue;
            }

            String active = line.substring(0, firstColon).trim();
            String device = line.substring(lastColon + 1).trim();
            if (!interfaceName.equals(device)) {
                continue;
            }
            if (!"*".equals(active) && !"yes".equalsIgnoreCase(active)) {
                continue;
            }

            String ssid = unescape(line.substring(firstColon + 1, lastColon));
            if (ssid.isBlank() || "--".equals(ssid)) {
                return null;
            }
            return ssid;
        }
        return null;
    }

    private static boolean isDefaultRoute(String destination) {
        return "default".equals(destination) || "0.0.0.0/0".equals(destination);
    }

    private static boolean ignoredInterface(String name) {
        if (name == null || name.isBlank()) {
            return true;
        }
        return "lo".equals(name)
                || name.startsWith("docker")
                || name.startsWith("br-")
                || name.startsWith("veth")
                || name.startsWith("virbr")
                || name.startsWith("tun")
                || name.startsWith("tap")
                || name.startsWith("p2p-");
    }

    private static String networkCidr(String localIp, int prefixLength) {
        if (localIp == null || !localIp.matches("\\d{1,3}(?:\\.\\d{1,3}){3}")
                || prefixLength < 0 || prefixLength > 32) {
            return null;
        }
        try {
            InetAddress address = InetAddress.getByName(localIp);
            if (!(address instanceof Inet4Address)) {
                return null;
            }
            int value = ByteBuffer.wrap(address.getAddress()).getInt();
            int mask = prefixLength == 0 ? 0 : 0xFFFFFFFF << (32 - prefixLength);
            byte[] network = ByteBuffer.allocate(4).putInt(value & mask).array();
            return InetAddress.getByAddress(network).getHostAddress() + "/" + prefixLength;
        } catch (UnknownHostException e) {
            return null;
        }
    }

    private static String unescape(String value) {
        return value.replace("\\:", ":").replace("\\\\", "\\");
    }

    private static JsonNode parse(String stdout) {
        try {
            return JSON.readTree(stdout);
        } catch (IOException e) {
            return null;
        }
    }

    private static String text(JsonNode node, String field) {
        JsonNode value = node.get(field);
        return value == null || value.isNull() ? null : value.asText();
    }

    private static NetworkInfo empty() {
        return NetworkInfo.of(null, null, null, null, null);
    }

    private record Route(String interfaceName, String gateway) {
    }

    private record Address(String localIp, int prefixLength) {
    }
}
