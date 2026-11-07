package ro.cyberquest.engine.guard;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

class ScopeGuardTest {

    private static final String TEAM = "devspark";

    /** Laptopul este pe hotspot-ul echipei (RSH-devspark), in 192.168.1.0/24. */
    private static final NetworkContext HOTSPOT = new NetworkContext("192.168.1.0/24", "RSH-devspark", List.of(), TEAM);

    private static NetworkContext onSsid(String ssid) {
        return new NetworkContext("192.168.1.0/24", ssid, List.of(), TEAM);
    }

    @ParameterizedTest(name = "[{index}] {0} confirm={1} -> {2}")
    @CsvSource(delimiter = '|', textBlock = """
            # tinta                     | confirm | cod asteptat
            192.168.1.0/24              | true    | OK
            192.168.1.5                 | true    | OK
            ' 192.168.1.5 '             | true    | OK
            192.168.1.128/25            | true    | OK
            192.168.1.5                 | false   | CONFIRM_REQUIRED
            8.8.8.8                     | true    | PUBLIC_IP
            1.1.1.0/24                  | true    | PUBLIC_IP
            172.32.0.1                  | true    | PUBLIC_IP
            10.0.0.0/8                  | true    | TOO_LARGE
            192.168.0.0/16              | true    | TOO_LARGE
            192.168.0.0/23              | true    | TOO_LARGE
            192.168.50.0/24             | true    | OUT_OF_SCOPE
            10.1.2.3                    | true    | OUT_OF_SCOPE
            172.16.5.0/24               | true    | OUT_OF_SCOPE
            127.0.0.1                   | true    | RESERVED_IP
            169.254.1.1                 | true    | RESERVED_IP
            224.0.0.1                   | true    | RESERVED_IP
            255.255.255.255             | true    | RESERVED_IP
            0.0.0.0/0                   | true    | RESERVED_IP
            ::1                         | true    | IPV6_NOT_SUPPORTED
            fe80::1                     | true    | IPV6_NOT_SUPPORTED
            localhost                   | true    | INVALID_TARGET
            example.com                 | true    | INVALID_TARGET
            ''                          | true    | INVALID_TARGET
            192.168.1.256               | true    | INVALID_TARGET
            192.168.1                   | true    | INVALID_TARGET
            192.168.001.5               | true    | INVALID_TARGET
            192.168.1.0/33              | true    | INVALID_TARGET
            192.168.1.0/                | true    | INVALID_TARGET
            -sV                         | true    | INVALID_TARGET
            192.168.1.5 -oN /tmp/x      | true    | INVALID_TARGET
            '192.168.1.5;rm -rf /'      | true    | INVALID_TARGET
            """)
    void table(String target, boolean confirm, GuardCode expected) {
        GuardDecision d = ScopeGuard.check(target, HOTSPOT, confirm);
        assertEquals(expected, d.code(), d.messageEn());
        assertEquals(expected == GuardCode.OK, d.allowed());
        assertNotNull(d.messageRo());
        assertNotNull(d.messageEn());
        if (!d.allowed()) {
            assertNull(d.normalizedTarget(), "un refuz nu are voie sa dea o tinta pentru nmap");
        }
    }

    @Test
    void nullTargetIsInvalid() {
        assertEquals(GuardCode.INVALID_TARGET, ScopeGuard.check(null, HOTSPOT, true).code());
    }

    @Test
    void venueWifiIsRefusedEvenForItsOwnSubnet() {
        // Laptopul e conectat la Wi-Fi-ul locului: subreteaua lui e privata si "activa", dar nu e hotspot-ul echipei.
        NetworkContext venue = new NetworkContext("10.20.0.0/24", "SmartHack-Guest", List.of(), TEAM);
        assertEquals(GuardCode.NOT_TEAM_HOTSPOT, ScopeGuard.check("10.20.0.0/24", venue, true).code());
    }

    /** Regula hotspot-ului: SSID exact "RSH-" + numele echipei (aici devspark). */
    @ParameterizedTest(name = "[{index}] ssid=<{0}> -> {1}")
    @CsvSource(delimiter = '|', nullValues = "NULL", textBlock = """
            # ssid               | cod asteptat
            RSH-devspark         | OK
            RSH-12               | NOT_TEAM_HOTSPOT
            RSH-12345            | NOT_TEAM_HOTSPOT
            RSH-altechipa        | NOT_TEAM_HOTSPOT
            RSH-devspark2        | NOT_TEAM_HOTSPOT
            devspark             | NOT_TEAM_HOTSPOT
            RSH-                 | NOT_TEAM_HOTSPOT
            ''                   | NOT_TEAM_HOTSPOT
            NULL                 | NOT_TEAM_HOTSPOT
            rsh-devspark         | NOT_TEAM_HOTSPOT
            RSH-DEVSPARK         | NOT_TEAM_HOTSPOT
            ' RSH-devspark'      | NOT_TEAM_HOTSPOT
            'RSH-devspark '      | NOT_TEAM_HOTSPOT
            xRSH-devspark        | NOT_TEAM_HOTSPOT
            RSH-devspark-guest   | NOT_TEAM_HOTSPOT
            RSH devspark         | NOT_TEAM_HOTSPOT
            SmartHack-Guest      | NOT_TEAM_HOTSPOT
            """)
    void hotspotRule(String ssid, GuardCode expected) {
        GuardDecision d = ScopeGuard.check("192.168.1.5", onSsid(ssid), true);
        assertEquals(expected, d.code(), "ssid=<" + ssid + "> " + d.messageEn());
        assertEquals(expected == GuardCode.OK, ScopeGuard.isTeamHotspot(ssid, TEAM));
        if (expected == GuardCode.NOT_TEAM_HOTSPOT) {
            assertTrue(d.messageRo().contains("RSH-devspark"), d.messageRo());
            assertTrue(d.messageEn().contains("RSH-devspark"), d.messageEn());
        }
    }

    @Test
    void teamNameComesFromTheContext() {
        NetworkContext other = new NetworkContext("192.168.1.0/24", "RSH-altechipa", List.of(), "altechipa");
        assertTrue(ScopeGuard.check("192.168.1.5", other, true).allowed());
        NetworkContext devsparkOnOther = new NetworkContext("192.168.1.0/24", "RSH-devspark", List.of(), "altechipa");
        assertEquals(GuardCode.NOT_TEAM_HOTSPOT, ScopeGuard.check("192.168.1.5", devsparkOnOther, true).code());
        assertEquals("RSH-devspark", ScopeGuard.expectedSsid(ScopeGuard.DEFAULT_TEAM_NAME));
    }

    @Test
    void missingTeamNameRefusesEveryHotspot() {
        for (String team : new String[]{null, "", "   "}) {
            NetworkContext ctx = new NetworkContext("192.168.1.0/24", "RSH-devspark", List.of(), team);
            GuardDecision d = ScopeGuard.check("192.168.1.5", ctx, true);
            assertEquals(GuardCode.NOT_TEAM_HOTSPOT, d.code(), String.valueOf(team));
            assertTrue(d.messageEn().contains("team name is not configured"), d.messageEn());
            assertFalse(ScopeGuard.isTeamHotspot("RSH-", team));
            assertNull(ScopeGuard.expectedSsid(team));
        }
    }

    @Test
    void unknownActiveSubnetIsRefused() {
        NetworkContext ctx = new NetworkContext(null, "RSH-devspark", List.of(), TEAM);
        assertEquals(GuardCode.OUT_OF_SCOPE, ScopeGuard.check("192.168.1.5", ctx, true).code());
    }

    @Test
    void allowlistNarrowsTheActiveSubnet() {
        NetworkContext ctx = new NetworkContext("192.168.1.0/24", "RSH-devspark", List.of("192.168.1.0/25"), TEAM);
        assertTrue(ScopeGuard.check("192.168.1.5", ctx, true).allowed());
        assertEquals(GuardCode.OUT_OF_SCOPE, ScopeGuard.check("192.168.1.200", ctx, true).code());
        assertEquals(GuardCode.OUT_OF_SCOPE, ScopeGuard.check("192.168.1.0/24", ctx, true).code());
    }

    @Test
    void allowlistCannotWidenBeyondActiveSubnet() {
        NetworkContext ctx = new NetworkContext("192.168.1.0/24", "RSH-devspark", List.of("192.168.0.0/16"), TEAM);
        assertEquals(GuardCode.OUT_OF_SCOPE, ScopeGuard.check("192.168.2.5", ctx, true).code());
    }

    @Test
    void firstRefusalWins() {
        // Publica si fara confirmare: raspunsul este PUBLIC_IP, nu CONFIRM_REQUIRED.
        assertEquals(GuardCode.PUBLIC_IP, ScopeGuard.check("8.8.8.8", HOTSPOT, false).code());
    }

    @Test
    void targetIsNormalized() {
        GuardDecision d = ScopeGuard.check("192.168.1.77/24", HOTSPOT, true);
        assertTrue(d.allowed());
        assertEquals("192.168.1.0/24", d.normalizedTarget());
        assertEquals("192.168.1.5/32", ScopeGuard.check("192.168.1.5", HOTSPOT, true).normalizedTarget());
    }

    @Test
    void untrustedInputIsTrimmedInMessages() {
        String longInput = "a".repeat(500);
        GuardDecision d = ScopeGuard.check(longInput, HOTSPOT, true);
        assertFalse(d.allowed());
        assertTrue(d.messageEn().length() < 300);
    }
}
