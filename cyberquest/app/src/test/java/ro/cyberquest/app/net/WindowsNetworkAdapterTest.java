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

    // ------------------------------------------------------------------ Windows (laptop principal), 2026-11

    /**
     * Iesire reala {@code netsh wlan show interfaces} (Windows 11, en-US, 2026-11), anonimizata: SSID-ul real
     * a fost inlocuit cu RSH-devspark, MAC-urile si GUID-ul cu valori inventate. Pastreaza formatul exact:
     * CRLF, spatii la final pe "Signal" si "Profile", liniile QoS cu alta aliniere.
     */
    private static final String NETSH_WINDOWS_2026 = String.join("\r\n",
            "",
            "There is 1 interface on the system: ",
            "",
            "    Name                   : Wi-Fi",
            "    Description            : Realtek 8922AE WiFi 7 PCI-E NIC",
            "    GUID                   : 00000000-0000-4000-8000-000000000000",
            "    Physical address       : aa:bb:cc:00:00:01",
            "    Interface type         : Primary",
            "    State                  : connected",
            "    SSID                   : RSH-devspark",
            "    AP BSSID               : aa:bb:cc:00:00:02",
            "    Band                   : 5 GHz",
            "    Channel                : 64",
            "    Network type           : Infrastructure",
            "    Radio type             : 802.11ax",
            "    Authentication         : WPA2-Personal",
            "    Cipher                 : CCMP",
            "    Connection mode        : Auto Connect",
            "    Receive rate (Mbps)    : 573.5",
            "    Transmit rate (Mbps)   : 573.5",
            "    Signal                 : 100% ",
            "    Profile                : RSH-devspark ",
            "    QoS MSCS Configured         : 0",
            "    QoS Map Configured          : 0",
            "    QoS Map Allowed by Policy   : 0",
            "",
            "");

    /** Rutele reale de pe acelasi laptop: Wi-Fi activ (index 9), placi "Wi-Fi 2/5" fara ruta (APIPA). */
    private static final String ROUTES_WINDOWS_2026 = "{\"routes\":{\"InterfaceIndex\":9,\"InterfaceAlias\":\"Wi-Fi\","
            + "\"NextHop\":\"172.20.10.1\",\"RouteMetric\":0,\"InterfaceMetric\":35},"
            + "\"addrs\":[{\"InterfaceIndex\":7,\"IPAddress\":\"169.254.10.1\",\"PrefixLength\":16},"
            + "{\"InterfaceIndex\":4,\"IPAddress\":\"169.254.10.2\",\"PrefixLength\":16},"
            + "{\"InterfaceIndex\":9,\"IPAddress\":\"172.20.10.4\",\"PrefixLength\":28},"
            + "{\"InterfaceIndex\":1,\"IPAddress\":\"127.0.0.1\",\"PrefixLength\":8}]}";

    private static String netshWith(String ssidLine) {
        return NETSH_WINDOWS_2026.replace("    SSID                   : RSH-devspark", ssidLine);
    }

    @Test
    void realWindowsOutputWithCrlfAndTrailingSpaces() {
        NetworkInfo info = new WindowsNetworkAdapter(runner(ROUTES_WINDOWS_2026, NETSH_WINDOWS_2026)).detect();
        assertEquals("Wi-Fi", info.interfaceName());
        assertEquals("172.20.10.4", info.localIp());
        assertEquals("172.20.10.0/28", info.subnet());
        assertEquals("172.20.10.1", info.gateway());
        assertEquals("RSH-devspark", info.ssid(), "SSID, nu AP BSSID si nici Profile (care are spatiu la final)");
        assertTrue(info.isTeamHotspot(TEAM));
    }

    @Test
    void ssidIsKeptExactlyIncludingSpaces() {
        assertEquals("UnivBuc Free", new WindowsNetworkAdapter(runner(ROUTES_WINDOWS_2026,
                netshWith("    SSID                   : UnivBuc Free"))).detect().ssid());

        // Regula hotspot-ului este "exact, fara trim": spatiile din SSID nu se pierd la parsare.
        NetworkInfo leading = new WindowsNetworkAdapter(runner(ROUTES_WINDOWS_2026,
                netshWith("    SSID                   :  RSH-devspark"))).detect();
        assertEquals(" RSH-devspark", leading.ssid());
        assertFalse(leading.isTeamHotspot(TEAM));

        NetworkInfo trailing = new WindowsNetworkAdapter(runner(ROUTES_WINDOWS_2026,
                netshWith("    SSID                   : RSH-devspark "))).detect();
        assertEquals("RSH-devspark ", trailing.ssid());
        assertFalse(trailing.isTeamHotspot(TEAM));

        assertNull(new WindowsNetworkAdapter(runner(ROUTES_WINDOWS_2026,
                netshWith("    SSID                   : "))).detect().ssid(), "SSID gol = neconectat");
    }

    @Test
    void disconnectedWifiWithCrlfHasNoSsid() {
        String disconnected = NETSH_WINDOWS_2026
                .replace("State                  : connected", "State                  : disconnected")
                .replaceAll("    (SSID|AP BSSID|Profile)[^\r\n]*\r\n", "");
        NetworkInfo info = new WindowsNetworkAdapter(runner(ROUTES_WINDOWS_2026, disconnected)).detect();
        assertNull(info.ssid());
        assertFalse(info.isTeamHotspot(TEAM));
    }

    /**
     * Ruta activa pe Ethernet (sau VPN / tethering USB), iar Wi-Fi conectat la RSH-devspark: SSID-ul nu se
     * imprumuta de la Wi-Fi, altfel guardrail-ul ar accepta subreteaua Ethernet ca fiind hotspot-ul.
     */
    @Test
    void ssidIsNotBorrowedFromAnotherInterface() {
        String ethernet = "{\"routes\":[{\"InterfaceIndex\":12,\"InterfaceAlias\":\"Ethernet\",\"NextHop\":\"192.168.0.1\","
                + "\"RouteMetric\":0,\"InterfaceMetric\":25},{\"InterfaceIndex\":9,\"InterfaceAlias\":\"Wi-Fi\","
                + "\"NextHop\":\"172.20.10.1\",\"RouteMetric\":0,\"InterfaceMetric\":35}],"
                + "\"addrs\":[{\"InterfaceIndex\":12,\"IPAddress\":\"192.168.0.23\",\"PrefixLength\":24},"
                + "{\"InterfaceIndex\":9,\"IPAddress\":\"172.20.10.4\",\"PrefixLength\":28}]}";
        NetworkInfo info = new WindowsNetworkAdapter(runner(ethernet, NETSH_WINDOWS_2026)).detect();
        assertEquals("Ethernet", info.interfaceName());
        assertEquals("192.168.0.0/24", info.subnet());
        assertNull(info.ssid());
        assertFalse(info.isTeamHotspot(TEAM));
    }

    @Test
    void twoWifiInterfacesUseTheOneWithTheActiveRoute() {
        String twoBlocks = NETSH_WINDOWS_2026.replace("SSID                   : RSH-devspark", "SSID                   : Alta retea")
                + String.join("\r\n",
                "    Name                   : Wi-Fi 2",
                "    Description            : USB WiFi",
                "    State                  : connected",
                "    SSID                   : RSH-devspark",
                "    AP BSSID               : aa:bb:cc:00:00:03",
                "");
        String wifi2 = "{\"routes\":{\"InterfaceIndex\":20,\"InterfaceAlias\":\"Wi-Fi 2\",\"NextHop\":\"192.168.43.1\","
                + "\"RouteMetric\":0,\"InterfaceMetric\":20},"
                + "\"addrs\":{\"InterfaceIndex\":20,\"IPAddress\":\"192.168.43.50\",\"PrefixLength\":24}}";
        NetworkInfo onWifi2 = new WindowsNetworkAdapter(runner(wifi2, twoBlocks)).detect();
        assertEquals("RSH-devspark", onWifi2.ssid());
        assertEquals("192.168.43.0/24", onWifi2.subnet());

        NetworkInfo onWifi = new WindowsNetworkAdapter(runner(ROUTES_WINDOWS_2026, twoBlocks)).detect();
        assertEquals("Alta retea", onWifi.ssid(), "\"Wi-Fi 2\" nu se confunda cu \"Wi-Fi\"");
        assertFalse(onWifi.isTeamHotspot(TEAM));
    }

    @Test
    void commandsAreArgumentLists() {
        assertEquals(List.of("netsh", "wlan", "show", "interfaces"), WindowsNetworkAdapter.WLAN_COMMAND);
        assertEquals("powershell.exe", WindowsNetworkAdapter.ROUTES_COMMAND.get(0));
        assertEquals(5, WindowsNetworkAdapter.ROUTES_COMMAND.size());
    }
}
