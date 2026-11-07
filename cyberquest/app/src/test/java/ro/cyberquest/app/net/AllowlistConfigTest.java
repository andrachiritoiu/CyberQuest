package ro.cyberquest.app.net;

import org.junit.jupiter.api.Test;
import ro.cyberquest.engine.guard.GuardCode;
import ro.cyberquest.engine.guard.ScopeGuard;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

/** C4: allowlist-ul configurabil (cyberquest.scan.allowlist) restrange zona permisa; nu o poate largi. */
class AllowlistConfigTest {

    private final NetworkAdapter mock = new MockNetworkAdapter(); // 192.168.1.0/24, RSH-devspark

    @Test
    void emptyAllowlistMeansActiveSubnet() {
        TeamHotspot team = new TeamHotspot(mock, "devspark", "");
        assertEquals(List.of(), team.allowlist());
        assertTrue(ScopeGuard.check("192.168.1.200", team.currentContext(), true).allowed());
    }

    @Test
    void allowlistNarrowsTheScanArea() {
        TeamHotspot team = new TeamHotspot(mock, "devspark", " 192.168.1.0/25 , 192.168.1.200/32 ");
        assertEquals(List.of("192.168.1.0/25", "192.168.1.200/32"), team.allowlist());
        assertTrue(ScopeGuard.check("192.168.1.5", team.currentContext(), true).allowed());
        assertTrue(ScopeGuard.check("192.168.1.200", team.currentContext(), true).allowed());
        assertEquals(GuardCode.OUT_OF_SCOPE, ScopeGuard.check("192.168.1.150", team.currentContext(), true).code());
        assertEquals(GuardCode.OUT_OF_SCOPE, ScopeGuard.check("192.168.1.0/24", team.currentContext(), true).code());
    }

    @Test
    void allowlistCannotWidenBeyondTheActiveSubnet() {
        TeamHotspot team = new TeamHotspot(mock, "devspark", "192.168.0.0/16");
        assertEquals(GuardCode.OUT_OF_SCOPE, ScopeGuard.check("192.168.2.5", team.currentContext(), true).code());
    }

    @Test
    void invalidEntriesStopStartup() {
        for (String bad : new String[]{"example.com", "192.168.1.0/24;rm -rf", "fe80::/64", "10.0.0"}) {
            assertThrows(IllegalStateException.class, () -> new TeamHotspot(mock, "devspark", bad), bad);
        }
    }
}
