package ro.cyberquest.app.net;

import ro.cyberquest.engine.guard.NetworkContext;
import ro.cyberquest.engine.guard.ScopeGuard;

import java.util.List;

/**
 * Ce vede adaptorul de retea (Windows, Linux, mock). Orice camp poate fi null daca nu s-a putut detecta.
 * Nu stie numele echipei: daca reteaua este hotspot-ul echipei decide {@link TeamHotspot}
 * (cyberquest.team-name), iar raspunsul API este {@link TeamHotspot.NetworkStatus}.
 */
public record NetworkInfo(String interfaceName, String localIp, String subnet, String gateway, String ssid) {

    public static NetworkInfo of(String interfaceName, String localIp, String subnet, String gateway, String ssid) {
        return new NetworkInfo(interfaceName, localIp, subnet, gateway, ssid);
    }

    /** SSID-ul este exact "RSH-" + teamName. */
    public boolean isTeamHotspot(String teamName) {
        return ScopeGuard.isTeamHotspot(ssid, teamName);
    }

    /** Contextul pentru ScopeGuard. Allowlist gol = doar subreteaua activa. */
    public NetworkContext toGuardContext(String teamName) {
        return new NetworkContext(subnet, ssid, List.of(), teamName);
    }
}
