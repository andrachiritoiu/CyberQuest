package ro.cyberquest.app.net;

import com.fasterxml.jackson.annotation.JsonProperty;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import ro.cyberquest.engine.guard.NetworkContext;
import ro.cyberquest.engine.guard.ScopeGuard;

import java.nio.charset.StandardCharsets;
import java.util.regex.Pattern;

/**
 * Singurul loc din app care stie numele echipei (cyberquest.team-name, implicit "devspark").
 * Hotspot-ul echipei este exact "RSH-" + numele echipei; regula in sine este in engine (ScopeGuard).
 */
@Component
public class TeamHotspot {

    /** Litere, cifre, '-' si '_'; SSID-ul are maxim 32 de octeti, iar "RSH-" ocupa 4. */
    private static final Pattern VALID_NAME = Pattern.compile("^[A-Za-z0-9_-]+$");

    /** Raspunsul GET /api/network/info. */
    public record NetworkStatus(String interfaceName, String localIp, String subnet, String gateway, String ssid,
                                @JsonProperty("is_team_hotspot") boolean isTeamHotspot, String expectedSsid) {
    }

    private final NetworkAdapter network;
    private final String teamName;

    public TeamHotspot(NetworkAdapter network,
                       @Value("${cyberquest.team-name:" + ScopeGuard.DEFAULT_TEAM_NAME + "}") String teamName) {
        String name = teamName == null ? "" : teamName.trim();
        if (!VALID_NAME.matcher(name).matches()
                || ScopeGuard.expectedSsid(name).getBytes(StandardCharsets.UTF_8).length > 32) {
            // Pornire oprita: fara un nume valid, guardrail-ul nu ar putea recunoaste niciodata hotspot-ul.
            throw new IllegalStateException("cyberquest.team-name invalid: '" + teamName
                    + "' (doar litere, cifre, '-' si '_'; maxim 28 de caractere)");
        }
        this.network = network;
        this.teamName = name;
    }

    public String teamName() {
        return teamName;
    }

    public String expectedSsid() {
        return ScopeGuard.expectedSsid(teamName);
    }

    /** Reteaua de acum, pentru ScopeGuard (detectata la fiecare apel). */
    public NetworkContext currentContext() {
        return network.detect().toGuardContext(teamName);
    }

    public NetworkStatus currentStatus() {
        NetworkInfo info = network.detect();
        return new NetworkStatus(info.interfaceName(), info.localIp(), info.subnet(), info.gateway(), info.ssid(),
                info.isTeamHotspot(teamName), expectedSsid());
    }
}
