package ro.cyberquest.app.net;

import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

class WindowsNetworkAdapterTest {

    private static final String TEAM = "devspark";

    /** Iesire reala de pe laptopul de dezvoltare (Windows 11, hotspot RSH-12345). */
    private static final String ROUTES_REAL = "{\"addrs\":[{\"InterfaceIndex\":7,\"IPAddress\":\"169.254.41.188\",\"PrefixLength\":16},"
            + "{\"InterfaceIndex\":4,\"IPAddress\":\"169.254.95.211\",\"PrefixLength\":16},"
            + "{\"InterfaceIndex\":9,\"IPAddress\":\"172.20.10.2\",\"PrefixLength\":28},"
            + "{\"InterfaceIndex\":1,\"IPAddress\":\"127.0.0.1\",\"PrefixLength\":8}],"
            + "\"routes\":[{\"InterfaceIndex\":9,\"InterfaceAlias\":\"Wi-Fi\",\"NextHop\":\"172.20.10.1\",\"RouteMetric\":0,\"InterfaceMetric\":45}]}";

    private static final String NETSH_REAL = """

            There is 1 interface on the system:

                Name                   : Wi-Fi
                Description            : Realtek 8922AE WiFi 7 PCI-E NIC
                State                  : connected
                SSID                   : RSH-12345
                AP BSSID               : 32:a4:a2:bd:df:fc
                Profile                : RSH-12345
            """;

    /** Windows in romana: etichetele sunt traduse, "SSID" nu. */
    private static final String NETSH_RO = """
            Există 1 interfață în sistem:

                Nume                   : Wi-Fi
                Descriere              : Intel Wi-Fi
                Stare                  : conectat
                SSID                   : RSH-7
                AP BSSID               : aa:bb:cc:dd:ee:ff
            """;

    private static final String NETSH_DISCONNECTED = """
            There is 1 interface on the system:

                Name                   : Wi-Fi
                State                  : disconnected
            """;

    private static CommandRunner runner(String routes, String netsh) {
        return command -> {
            if (command.equals(WindowsNetworkAdapter.ROUTES_COMMAND)) {
                return routes == null ? CommandResult.failed() : CommandResult.ok(routes);
            }
            if (command.equals(WindowsNetworkAdapter.WLAN_COMMAND)) {
                return netsh == null ? CommandResult.failed() : CommandResult.ok(netsh);
            }
            throw new AssertionError("Comanda neasteptata: " + command);
        };
    }

    @Test
    void realLaptopOutput() {
        NetworkInfo info = new WindowsNetworkAdapter(runner(ROUTES_REAL, NETSH_REAL)).detect();
        assertEquals("Wi-Fi", info.interfaceName());
        assertEquals("172.20.10.2", info.localIp());
        assertEquals("172.20.10.0/28", info.subnet());
        assertEquals("172.20.10.1", info.gateway());
        assertEquals("RSH-12345", info.ssid());
        // regula noua: hotspot-ul echipei este exact RSH-devspark, deci RSH-12345 nu mai este acceptat
        assertFalse(info.isTeamHotspot(TEAM));
        assertTrue(info.isTeamHotspot("12345"));
    }

    @Test
    void localizedNetshStillFindsSsid() {
        NetworkInfo info = new WindowsNetworkAdapter(runner(ROUTES_REAL, NETSH_RO.replace("RSH-7", "RSH-devspark")))
                .detect();
        assertEquals("RSH-devspark", info.ssid());
        assertTrue(info.isTeamHotspot(TEAM));
    }

    @Test
    void disconnectedWifiHasNoSsid() {
        NetworkInfo info = new WindowsNetworkAdapter(runner(ROUTES_REAL, NETSH_DISCONNECTED)).detect();
        assertNull(info.ssid());
        assertFalse(info.isTeamHotspot(TEAM));
        assertEquals("172.20.10.0/28", info.subnet());
    }

    @Test
    void ethernetWithoutWlanServiceHasNoSsid() {
        NetworkInfo info = new WindowsNetworkAdapter(runner(ROUTES_REAL, null)).detect();
        assertNull(info.ssid());
    }

    @Test
    void singleRouteObjectAndVirtualAdapters() {
        // ConvertTo-Json scrie un element ca obiect; vEthernet (WSL/Hyper-V) are metrica mai mica dar se ignora.
        String json = "{\"addrs\":{\"InterfaceIndex\":12,\"IPAddress\":\"192.168.0.23\",\"PrefixLength\":24},"
                + "\"routes\":[{\"InterfaceIndex\":30,\"InterfaceAlias\":\"vEthernet (WSL)\",\"NextHop\":\"172.17.0.1\",\"RouteMetric\":0,\"InterfaceMetric\":5},"
                + "{\"InterfaceIndex\":12,\"InterfaceAlias\":\"Ethernet\",\"NextHop\":\"192.168.0.1\",\"RouteMetric\":0,\"InterfaceMetric\":25}]}";
        NetworkInfo info = new WindowsNetworkAdapter(runner(json, null)).detect();
        assertEquals("Ethernet", info.interfaceName());
        assertEquals("192.168.0.0/24", info.subnet());
        assertEquals("192.168.0.1", info.gateway());
    }

    @Test
    void lowestCombinedMetricWins() {
        String json = "{\"addrs\":[{\"InterfaceIndex\":1,\"IPAddress\":\"10.0.0.5\",\"PrefixLength\":24},"
                + "{\"InterfaceIndex\":2,\"IPAddress\":\"192.168.43.10\",\"PrefixLength\":24}],"
                + "\"routes\":[{\"InterfaceIndex\":1,\"InterfaceAlias\":\"Ethernet\",\"NextHop\":\"10.0.0.1\",\"RouteMetric\":0,\"InterfaceMetric\":50},"
                + "{\"InterfaceIndex\":2,\"InterfaceAlias\":\"Wi-Fi\",\"NextHop\":\"192.168.43.1\",\"RouteMetric\":0,\"InterfaceMetric\":35}]}";
        assertEquals("Wi-Fi", new WindowsNetworkAdapter(runner(json, null)).detect().interfaceName());
    }

    @Test
    void failuresLeaveEverythingNull() {
        for (String bad : new String[]{null, "", "not json", "[]", "{\"routes\":[]}"}) {
            NetworkInfo info = new WindowsNetworkAdapter(runner(bad, NETSH_REAL)).detect();
            assertNull(info.subnet(), String.valueOf(bad));
            assertNull(info.gateway());
            assertFalse(info.isTeamHotspot(TEAM));
        }
    }

    @Test
    void cidrAndVirtualHelpers() {
        assertEquals("172.20.10.0/28", WindowsNetworkAdapter.networkCidr("172.20.10.2", 28));
        assertEquals("192.168.1.0/24", WindowsNetworkAdapter.networkCidr("192.168.1.77", 24));
        assertNull(WindowsNetworkAdapter.networkCidr("fe80::1", 64));
        assertTrue(WindowsNetworkAdapter.isVirtual("vEthernet (Default Switch)"));
        assertTrue(WindowsNetworkAdapter.isVirtual("VirtualBox Host-Only Network"));
        assertFalse(WindowsNetworkAdapter.isVirtual("Wi-Fi"));
        assertFalse(WindowsNetworkAdapter.isVirtual("Ethernet 2"));
    }

    @Test
    void commandsAreArgumentLists() {
        assertEquals(List.of("netsh", "wlan", "show", "interfaces"), WindowsNetworkAdapter.WLAN_COMMAND);
        assertEquals("powershell.exe", WindowsNetworkAdapter.ROUTES_COMMAND.get(0));
        assertEquals(5, WindowsNetworkAdapter.ROUTES_COMMAND.size());
    }
}
