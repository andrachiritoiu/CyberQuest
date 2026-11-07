package ro.cyberquest.app.ask;

import org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpStatus;
import ro.cyberquest.app.api.ApiException;

@Configuration
public class AskConfiguration {
    @Bean
    @ConditionalOnMissingBean(ScanAccessPolicy.class)
    ScanAccessPolicy unavailableOwnershipPolicy() {
        return (user, scanId) -> {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "SCAN_AUTHORIZATION_NOT_CONFIGURED",
                    "Verificarea dreptului de acces la scanare nu este configurată.",
                    "Scan ownership authorization is not configured.");
        };
    }
}
