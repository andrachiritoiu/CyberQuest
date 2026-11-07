package ro.cyberquest.app.net;

import org.junit.jupiter.api.Test;
import ro.cyberquest.engine.guard.GuardCode;
import ro.cyberquest.engine.guard.GuardDecision;
import ro.cyberquest.engine.guard.ScopeGuard;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

class LinuxNetworkAdapterTest {

    /** cyberquest.team-name implicit: hotspot-ul echipei este RSH-devspark. */
    private static final String TEAM = "devspark";

    private static final String ROUTE = "ip -j route";
    private static final String NMCLI = "nmcli -t -f IN-USE,SSID,DEVICE dev wifi";

    @Test
    void detectsWifiInterfaceAddressSubnetGatewayAndSsid() throws IOException {
        NetworkInfo info = adapter(Map.of(
                ROUTE, fixture("ip-route-linux.json"),
                addr("wlp2s0"), fixture("ip-addr-wlan0.json"),
                NMCLI, fixture("nmcli-wifi-devspark.txt")
        )).detect();

        assertEquals("wlp2s0", info.interfaceName());
        assertEquals("192.168.1.42", info.localIp());
        assertEquals("192.168.1.0/24", info.subnet());
        assertEquals("192.168.1.1", info.gateway());
        assertEquals("RSH-devspark", info.ssid());
        assertTrue(info.isTeamHotspot(TEAM));

        GuardDecision decision = ScopeGuard.check("192.168.1.5", info.toGuardContext(TEAM), true);
        assertTrue(decision.allowed(), decision.messageEn());
        assertNotNull(decision.normalizedTarget());
    }

    @Test
    void oldNumericSsidIsRejectedByScopeGuard() throws IOException {
        NetworkInfo info = adapter(Map.of(
                ROUTE, fixture("ip-route-linux.json"),
                addr("wlp2s0"), fixture("ip-addr-wlan0.json"),
                NMCLI, fixture("nmcli-wifi-rs12.txt")
        )).detect();

        assertEquals("RSH-12", info.ssid());
        assertFalse(info.isTeamHotspot(TEAM));

        GuardDecision decision = ScopeGuard.check("192.168.1.5", info.toGuardContext(TEAM), true);
        assertFalse(decision.allowed());
        assertEquals(GuardCode.NOT_TEAM_HOTSPOT, decision.code());
    }

    @Test
    void ignoresDockerBridgeDefaultRouteWhenWifiDefaultExists() throws IOException {
        NetworkInfo info = adapter(Map.of(
                ROUTE, fixture("ip-route-docker-default.json"),
                addr("wlp2s0"), fixture("ip-addr-wlan0.json"),
                NMCLI, fixture("nmcli-wifi-devspark.txt")
        )).detect();

        assertEquals("wlp2s0", info.interfaceName());
        assertEquals("192.168.1.1", info.gateway());
        assertEquals("192.168.1.0/24", info.subnet());
    }

    @Test
    void returnsEmptyWhenOnlyDockerDefaultRouteExists() throws IOException {
        NetworkInfo info = adapter(Map.of(ROUTE, fixture("ip-route-only-docker.json"))).detect();

        assertNull(info.interfaceName());
        assertNull(info.localIp());
        assertNull(info.subnet());
        assertNull(info.gateway());
        assertNull(info.ssid());
        assertFalse(info.isTeamHotspot(TEAM));
    }

    @Test
    void choosesLowestMetricDefaultRoute() throws IOException {
        NetworkInfo info = adapter(Map.of(
                ROUTE, fixture("ip-route-multi-default.json"),
                addr("eno1"), fixture("ip-addr-eno1.json"),
                NMCLI, fixture("nmcli-wifi-rs12.txt")
        )).detect();

        assertEquals("eno1", info.interfaceName());
        assertEquals("10.0.0.50", info.localIp());
        assertEquals("10.0.0.0/24", info.subnet());
        assertEquals("10.0.0.1", info.gateway());
        assertNull(info.ssid());
    }

    @Test
    void leavesSsidNullWhenWifiIsMissing() throws IOException {
        NetworkInfo info = adapter(Map.of(
                ROUTE, fixture("ip-route-linux.json"),
                addr("wlp2s0"), fixture("ip-addr-wlan0.json"),
                NMCLI, fixture("nmcli-wifi-none.txt")
        )).detect();

        assertEquals("192.168.1.0/24", info.subnet());
        assertNull(info.ssid());
        assertFalse(info.isTeamHotspot(TEAM));
    }

    @Test
    void handlesDisconnectedInterface() throws IOException {
        NetworkInfo info = adapter(Map.of(
                ROUTE, fixture("ip-route-linux.json"),
                addr("wlp2s0"), fixture("ip-addr-down.json"),
                NMCLI, fixture("nmcli-wifi-none.txt")
        )).detect();

        assertEquals("wlp2s0", info.interfaceName());
        assertNull(info.localIp());
        assertNull(info.subnet());
        assertEquals("192.168.1.1", info.gateway());
        assertNull(info.ssid());
    }

    @Test
    void handlesInterfaceWithoutIpv4Address() throws IOException {
        NetworkInfo info = adapter(Map.of(
                ROUTE, fixture("ip-route-linux.json"),
                addr("wlp2s0"), fixture("ip-addr-no-inet.json"),
                NMCLI, fixture("nmcli-wifi-none.txt")
        )).detect();

        assertNull(info.localIp());
        assertNull(info.subnet());
    }

    @Test
    void handlesCommandFailureWithoutThrowing() {
        NetworkInfo info = adapter(Map.of()).detect();

        assertNull(info.interfaceName());
        assertNull(info.localIp());
        assertNull(info.subnet());
        assertNull(info.gateway());
        assertNull(info.ssid());
    }

    @Test
    void handlesMalformedRouteJson() throws IOException {
        NetworkInfo info = adapter(Map.of(ROUTE, fixture("ip-route-malformed.txt"))).detect();

        assertNull(info.interfaceName());
        assertNull(info.subnet());
    }

    @Test
    void unescapesColonInSsid() throws IOException {
        NetworkInfo info = adapter(Map.of(
                ROUTE, fixture("ip-route-linux.json"),
                addr("wlp2s0"), fixture("ip-addr-wlan0.json"),
                NMCLI, fixture("nmcli-wifi-escaped.txt")
        )).detect();

        assertEquals("My:SSID", info.ssid());
    }

    @Test
    void ignoresActiveSsidOnAnotherInterface() throws IOException {
        NetworkInfo info = adapter(Map.of(
                ROUTE, fixture("ip-route-linux.json"),
                addr("wlp2s0"), fixture("ip-addr-wlan0.json"),
                NMCLI, fixture("nmcli-wifi-other-device.txt")
        )).detect();

        assertNull(info.ssid());
    }

    @Test
    void normalizesSubnetFromPrefixLength() throws IOException {
        NetworkInfo info = adapter(Map.of(
                ROUTE, fixture("ip-route-172-20.json"),
                addr("wlp2s0"), fixture("ip-addr-172-20.json"),
                NMCLI, fixture("nmcli-wifi-none.txt")
        )).detect();

        assertEquals("172.20.10.12", info.localIp());
        assertEquals("172.20.10.0/28", info.subnet());
        assertEquals("172.20.10.1", info.gateway());
    }

    private static LinuxNetworkAdapter adapter(Map<String, String> outputs) {
        return new LinuxNetworkAdapter(command -> {
            String stdout = outputs.get(String.join(" ", command));
            return stdout == null ? CommandResult.failed() : CommandResult.ok(stdout);
        });
    }

    private static String addr(String interfaceName) {
        return "ip -j addr show dev " + interfaceName;
    }

    private static String fixture(String name) throws IOException {
        try (InputStream stream = LinuxNetworkAdapterTest.class.getResourceAsStream("/network/" + name)) {
            assertNotNull(stream, "missing fixture: " + name);
            return new String(stream.readAllBytes(), StandardCharsets.UTF_8);
        }
    }
}
