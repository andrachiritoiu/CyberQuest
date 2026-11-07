package ro.cyberquest.app.scan;

import ro.cyberquest.engine.guard.GuardDecision;

/**
 * Failure of a live scan.
 *
 * <p>{@link #decision()} is non-null only when ScopeGuard refused the scan; the
 * API layer can then map it through its existing guard-error machinery. Process
 * failures, timeouts, storage errors and invalid merged XML have a null decision.
 */
public class NmapScanException extends RuntimeException {

    private final GuardDecision decision;

    public NmapScanException(String message) {
        this(message, null, null);
    }

    public NmapScanException(String message, Throwable cause) {
        this(message, null, cause);
    }

    private NmapScanException(String message, GuardDecision decision, Throwable cause) {
        super(message, cause);
        this.decision = decision;
    }

    public static NmapScanException denied(GuardDecision decision) {
        String message = decision == null || decision.messageEn() == null
                ? "The live scan was not authorized."
                : decision.messageEn();
        return new NmapScanException(message, decision, null);
    }

    public static NmapScanException failed(String message, Throwable cause) {
        return new NmapScanException(message, cause);
    }

    public GuardDecision decision() {
        return decision;
    }

    public boolean isGuardDenial() {
        return decision != null;
    }
}
