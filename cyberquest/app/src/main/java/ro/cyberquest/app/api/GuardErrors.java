package ro.cyberquest.app.api;

import org.springframework.http.HttpStatus;
import ro.cyberquest.engine.guard.GuardDecision;

/** Transforma un refuz ScopeGuard in ApiException: 400 = cerere gresita, 403 = tinta nepermisa. */
public final class GuardErrors {

    private GuardErrors() {
    }

    public static ApiException toException(GuardDecision d) {
        HttpStatus status = switch (d.code()) {
            case INVALID_TARGET, IPV6_NOT_SUPPORTED, TOO_LARGE, CONFIRM_REQUIRED -> HttpStatus.BAD_REQUEST;
            case PUBLIC_IP, RESERVED_IP, OUT_OF_SCOPE, NOT_TEAM_HOTSPOT -> HttpStatus.FORBIDDEN;
            case OK -> throw new IllegalArgumentException("Decizia OK nu este o eroare");
        };
        return new ApiException(status, d.code().name(), d.messageRo(), d.messageEn());
    }
}
