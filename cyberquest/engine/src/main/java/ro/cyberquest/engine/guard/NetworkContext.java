package ro.cyberquest.engine.guard;

import java.util.List;

/**
 * Starea retelei in momentul verificarii. O completeaza app (NetworkAdapter + cyberquest.team-name),
 * sau argumentele CLI-ului guard-check (offline). Engine nu citeste configurarea: numele echipei vine aici.
 *
 * @param activeSubnet subreteaua la care este conectat laptopul, ex. "192.168.1.0/24"; null daca e necunoscuta
 * @param ssid         numele retelei Wi-Fi active; null daca nu se poate afla
 * @param allowlist    retele permise explicit; daca e goala, se foloseste doar activeSubnet
 * @param teamName     numele echipei; hotspot-ul acceptat este exact "RSH-" + teamName.
 *                     Null sau gol = niciun hotspot acceptat (configurare lipsa -> scanare refuzata)
 */
public record NetworkContext(String activeSubnet, String ssid, List<String> allowlist, String teamName) {

    public NetworkContext {
        allowlist = allowlist == null ? List.of() : List.copyOf(allowlist);
    }
}
