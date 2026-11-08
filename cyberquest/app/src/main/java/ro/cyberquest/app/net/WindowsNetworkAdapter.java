package ro.cyberquest.app.net;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * Implementarea Windows a {@link NetworkAdapter} (C8). Activa cu {@code cyberquest.network.adapter=windows}
 * sau automat pe Windows ({@code auto}, vezi NetworkAdapterConfig).
 *
 * <p>Surse (doar liste de argumente, fara shell intermediar si fara text de la utilizator in comenzi):
 * <ul>
 *   <li>un singur apel PowerShell: {@code Get-NetRoute} (ruta implicita IPv4) + {@code Get-NetIPAddress},
 *       ca JSON - un singur pornit de PowerShell (~2-3 s);</li>
 *   <li>{@code netsh wlan show interfaces}: SSID-ul retelei Wi-Fi conectate.</li>
 * </ul>
 * Orice valoare care nu se poate afla ramane null; ScopeGuard refuza atunci scanarea.
 * Adaptoarele virtuale (Hyper-V, WSL, VirtualBox, VMware, Docker, VPN, loopback) sunt ignorate.
 */
@Component
@ConditionalOnProperty(name = "cyberquest.network.adapter", havingValue = "windows")
public class WindowsNetworkAdapter implements NetworkAdapter {

    private static final ObjectMapper JSON = new ObjectMapper();
    private static final Duration TIMEOUT = Duration.ofSeconds(10);

    static final List<String> ROUTES_COMMAND = List.of("powershell.exe", "-NoProfile", "-NonInteractive", "-Command",
            "[Console]::OutputEncoding=[Text.Encoding]::UTF8; "
                    + "$r = @(Get-NetRoute -DestinationPrefix '0.0.0.0/0' -AddressFamily IPv4 -ErrorAction SilentlyContinue"
                    + " | Select-Object InterfaceIndex,InterfaceAlias,NextHop,RouteMetric,InterfaceMetric); "
                    + "$a = @(Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue"
                    + " | Select-Object InterfaceIndex,IPAddress,PrefixLength); "
                    + "@{routes=$r; addrs=$a} | ConvertTo-Json -Depth 3 -Compress");
    static final List<String> WLAN_COMMAND = List.of("netsh", "wlan", "show", "interfaces");

    private static final List<String> VIRTUAL = List.of("vethernet", "hyper-v", "wsl", "virtualbox", "vmware",
            "docker", "loopback", "bluetooth", "vpn", "tap-", "tun", "wireguard", "openvpn", "zerotier", "tailscale");

    private final CommandRunner runner;

    public WindowsNetworkAdapter() {
        this(new ProcessCommandRunner(TIMEOUT));
    }

    WindowsNetworkAdapter(CommandRunner runner) {
        this.runner = runner;
    }

    @Override
    public NetworkInfo detect() {
        CommandResult result = runner.run(ROUTES_COMMAND);
        JsonNode root = result.success() ? parse(result.stdout()) : null;
        if (root == null) {
            return NetworkInfo.of(null, null, null, null, null);
        }

        JsonNode best = null;
        long bestMetric = Long.MAX_VALUE;
        for (JsonNode route : array(root.get("routes"))) {
            String alias = text(route, "InterfaceAlias");
            if (alias == null || isVirtual(alias) || !route.hasNonNull("InterfaceIndex")) {
                continue;
            }
            // Windows alege ruta dupa RouteMetric + InterfaceMetric; facem la fel.
            long metric = route.path("RouteMetric").asLong(0) + route.path("InterfaceMetric").asLong(0);
            if (best == null || metric < bestMetric) {
                best = route;
                bestMetric = metric;
            }
        }
        if (best == null) {
            return NetworkInfo.of(null, null, null, null, null);
        }

        String alias = text(best, "InterfaceAlias");
        int index = best.get("InterfaceIndex").asInt();
        String gateway = text(best, "NextHop");
        if ("0.0.0.0".equals(gateway)) {
            gateway = null;
        }

        String localIp = null;
        String subnet = null;
        for (JsonNode addr : array(root.get("addrs"))) {
            if (addr.path("InterfaceIndex").asInt(-1) != index) {
                continue;
            }
            String ip = text(addr, "IPAddress");
            int prefix = addr.path("PrefixLength").asInt(-1);
            if (ip == null || ip.startsWith("169.254.") || prefix < 0 || prefix > 32) {
                continue;
            }
            String cidr = networkCidr(ip, prefix);
            if (cidr != null) {
                localIp = ip;
                subnet = cidr;
                break;
            }
        }
        return NetworkInfo.of(alias, localIp, subnet, gateway, connectedSsid(alias));
    }

    /**
     * Parseaza {@code netsh wlan show interfaces}. Etichetele sunt traduse pe un Windows in alta limba
     * ("Name" devine "Nume"), dar "SSID" nu. Asociem blocul de interfata dupa valoarea egala cu aliasul
     * (ex. "Wi-Fi") si citim doar cheia exacta "SSID" (nu "AP BSSID"). Fara linie SSID = neconectat.
     *
     * <p>SSID-ul vine doar din blocul interfetei cu ruta activa: daca ruta e pe Ethernet/VPN/USB, nu
     * imprumutam SSID-ul altei placi Wi-Fi (altfel subreteaua si SSID-ul ar fi de pe interfete diferite).
     * Valoarea SSID se pastreaza exact (netsh scrie "SSID<spatii>: valoare"; se scoate doar spatiul de dupa
     * ':'), pentru ca regula hotspot-ului este "exact, fara trim".
     */
    String connectedSsid(String alias) {
        if (alias == null) {
            return null;
        }
        CommandResult result = runner.run(WLAN_COMMAND);
        if (!result.success()) {
            return null;
        }
        List<List<String[]>> blocks = new ArrayList<>();
        List<String[]> current = new ArrayList<>();
        for (String line : result.stdout().split("\\R")) {
            int colon = line.indexOf(':');
            if (line.isBlank() || colon < 0) {
                if (!current.isEmpty()) {
                    blocks.add(current);
                    current = new ArrayList<>();
                }
                continue;
            }
            String raw = line.substring(colon + 1);
            current.add(new String[]{line.substring(0, colon).trim(), raw.trim(),
                    raw.startsWith(" ") ? raw.substring(1) : raw});
        }
        if (!current.isEmpty()) {
            blocks.add(current);
        }

        for (List<String[]> block : blocks) {
            String ssid = null;
            boolean isAlias = false;
            for (String[] kv : block) {
                if (kv[0].equals("SSID")) {
                    ssid = kv[2];
                }
                if (kv[1].equals(alias)) {
                    isAlias = true;
                }
            }
            if (isAlias) {
                return ssid == null || ssid.isBlank() ? null : ssid;
            }
        }
        return null; // interfata rutei active nu e Wi-Fi (sau nu e conectata): fara SSID
    }

    static boolean isVirtual(String alias) {
        String a = alias.toLowerCase(Locale.ROOT);
        for (String v : VIRTUAL) {
            if (a.contains(v)) {
                return true;
            }
        }
        return false;
    }

    static String networkCidr(String ip, int prefix) {
        String[] parts = ip.split("\\.", -1);
        if (parts.length != 4) {
            return null;
        }
        long value = 0;
        for (String p : parts) {
            if (!p.matches("\\d{1,3}")) {
                return null;
            }
            int octet = Integer.parseInt(p);
            if (octet > 255) {
                return null;
            }
            value = (value << 8) | octet;
        }
        long mask = prefix == 0 ? 0 : (0xFFFFFFFFL << (32 - prefix)) & 0xFFFFFFFFL;
        long net = value & mask;
        return String.format(Locale.ROOT, "%d.%d.%d.%d/%d",
                (net >> 24) & 0xFF, (net >> 16) & 0xFF, (net >> 8) & 0xFF, net & 0xFF, prefix);
    }

    /** ConvertTo-Json scrie un singur element ca obiect, nu ca lista. */
    private static List<JsonNode> array(JsonNode node) {
        List<JsonNode> out = new ArrayList<>();
        if (node == null || node.isNull()) {
            return out;
        }
        if (node.isArray()) {
            node.forEach(out::add);
        } else if (node.isObject()) {
            out.add(node);
        }
        return out;
    }

    private static JsonNode parse(String stdout) {
        try {
            String s = stdout == null ? "" : stdout.strip();
            if (s.startsWith("﻿")) {
                s = s.substring(1);
            }
            JsonNode node = JSON.readTree(s);
            return node != null && node.isObject() ? node : null;
        } catch (IOException e) {
            return null;
        }
    }

    private static String text(JsonNode node, String field) {
        JsonNode value = node.get(field);
        return value == null || value.isNull() || value.asText().isBlank() ? null : value.asText();
    }
}
