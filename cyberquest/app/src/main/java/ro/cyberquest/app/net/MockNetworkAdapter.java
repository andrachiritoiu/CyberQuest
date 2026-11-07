package ro.cyberquest.app.net;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

/**
 * Retea falsa, ca hotspot-ul echipei: 192.168.1.0/24, SSID RSH-devspark.
 * Activ doar cand cyberquest.network.adapter=mock (teste). Niciodata in demo: ar pacali guardrail-ul.
 */
@Component
@ConditionalOnProperty(name = "cyberquest.network.adapter", havingValue = "mock")
public class MockNetworkAdapter implements NetworkAdapter {

    @Override
    public NetworkInfo detect() {
        return NetworkInfo.of("wlan0", "192.168.1.42", "192.168.1.0/24", "192.168.1.1", "RSH-devspark");
    }
}
