package ro.cyberquest.app.net;

import com.fasterxml.jackson.annotation.JsonProperty;
import ro.cyberquest.engine.guard.NetworkContext;
import ro.cyberquest.engine.guard.ScopeGuard;

import java.util.List;

/**
 * Raspunsul GET /api/network/info (snake_case): interface_name, local_ip, subnet, gateway, ssid, is_team_hotspot.
 * Orice camp poate fi null daca nu s-a putut detecta.
 */
public record NetworkInfo(String interfaceName, String localIp, String subnet, String gateway, String ssid,
                          @JsonProperty("is_team_hotspot") boolean isTeamHotspot) {

    public static NetworkInfo of(String interfaceName, String localIp, String subnet, String gateway, String ssid) {
        return new NetworkInfo(interfaceName, localIp, subnet, gateway, ssid, ScopeGuard.isTeamHotspot(ssid));
    }

    /** Contextul pentru ScopeGuard. Allowlist gol = doar subreteaua activa. */
    public NetworkContext toGuardContext() {
        return new NetworkContext(subnet, ssid, List.of());
    }
}
