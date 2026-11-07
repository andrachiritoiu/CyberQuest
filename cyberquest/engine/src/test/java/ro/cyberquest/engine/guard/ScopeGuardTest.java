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

    /** Laptopul este pe hotspot-ul echipei, in 192.168.1.0/24. */
    private static final NetworkContext HOTSPOT = new NetworkContext("192.168.1.0/24", "RSH-12", List.of());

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
        NetworkContext venue = new NetworkContext("10.20.0.0/24", "SmartHack-Guest", List.of());
        assertEquals(GuardCode.NOT_TEAM_HOTSPOT, ScopeGuard.check("10.20.0.0/24", venue, true).code());
    }

    @Test
    void unknownSsidIsRefused() {
        NetworkContext ctx = new NetworkContext("192.168.1.0/24", null, List.of());
        assertEquals(GuardCode.NOT_TEAM_HOTSPOT, ScopeGuard.check("192.168.1.5", ctx, true).code());
    }

    @Test
    void ssidMustMatchExactly() {
        for (String ssid : List.of("RSH-", "RSH-12a", "rsh-12", "xRSH-12", "RSH 12")) {
            NetworkContext ctx = new NetworkContext("192.168.1.0/24", ssid, List.of());
            assertEquals(GuardCode.NOT_TEAM_HOTSPOT, ScopeGuard.check("192.168.1.5", ctx, true).code(), ssid);
        }
        assertTrue(ScopeGuard.isTeamHotspot("RSH-7"));
    }

    @Test
    void unknownActiveSubnetIsRefused() {
        NetworkContext ctx = new NetworkContext(null, "RSH-12", List.of());
        assertEquals(GuardCode.OUT_OF_SCOPE, ScopeGuard.check("192.168.1.5", ctx, true).code());
    }

    @Test
    void allowlistNarrowsTheActiveSubnet() {
        NetworkContext ctx = new NetworkContext("192.168.1.0/24", "RSH-12", List.of("192.168.1.0/25"));
        assertTrue(ScopeGuard.check("192.168.1.5", ctx, true).allowed());
        assertEquals(GuardCode.OUT_OF_SCOPE, ScopeGuard.check("192.168.1.200", ctx, true).code());
        assertEquals(GuardCode.OUT_OF_SCOPE, ScopeGuard.check("192.168.1.0/24", ctx, true).code());
    }

    @Test
    void allowlistCannotWidenBeyondActiveSubnet() {
        NetworkContext ctx = new NetworkContext("192.168.1.0/24", "RSH-12", List.of("192.168.0.0/16"));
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
