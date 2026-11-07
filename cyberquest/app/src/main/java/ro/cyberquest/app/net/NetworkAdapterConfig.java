package ro.cyberquest.app.net;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.Locale;

/**
 * Alegerea adaptorului de retea dupa {@code cyberquest.network.adapter}:
 * {@code auto} (implicit) = Windows sau Linux dupa sistemul de operare; {@code windows}, {@code linux}
 * sau {@code mock} = explicit. Pe un sistem necunoscut, adaptorul nu raporteaza nimic, deci ScopeGuard
 * refuza orice scanare live (sigur implicit).
 */
@Configuration
public class NetworkAdapterConfig {

    private static final Logger log = LoggerFactory.getLogger(NetworkAdapterConfig.class);

    @Bean
    @ConditionalOnProperty(name = "cyberquest.network.adapter", havingValue = "auto", matchIfMissing = true)
    public NetworkAdapter autoNetworkAdapter() {
        String os = System.getProperty("os.name", "").toLowerCase(Locale.ROOT);
        if (os.startsWith("windows")) {
            log.info("Adaptor de retea: Windows");
            return new WindowsNetworkAdapter();
        }
        if (os.contains("linux")) {
            log.info("Adaptor de retea: Linux");
            return new LinuxNetworkAdapter();
        }
        log.warn("Sistem necunoscut ({}): reteaua nu poate fi detectata, scanarea live va fi refuzata", os);
        return () -> NetworkInfo.of(null, null, null, null, null);
    }
}
