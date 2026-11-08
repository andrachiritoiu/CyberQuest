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

    /** Codul implicit al unei scanari live esuate (status failed, campul error). */
    public static final String NMAP_FAILED = "NMAP_FAILED";
    /** Executabilul nmap nu a putut fi pornit (lipseste din PATH / cyberquest.nmap.binary gresit). */
    public static final String NMAP_NOT_FOUND = "NMAP_NOT_FOUND";
    /** nmap nu are acces la pachete raw (fara administrator / Npcap lipsa sau restrictionat). */
    public static final String NMAP_PERMISSION = "NMAP_PERMISSION";

    private final GuardDecision decision;
    private final String errorCode;

    public NmapScanException(String message) {
        this(message, null, null, NMAP_FAILED);
    }

    public NmapScanException(String message, Throwable cause) {
        this(message, null, cause, NMAP_FAILED);
    }

    private NmapScanException(String message, GuardDecision decision, Throwable cause, String errorCode) {
        super(message, cause);
        this.decision = decision;
        this.errorCode = errorCode;
    }

    public static NmapScanException denied(GuardDecision decision) {
        String message = decision == null || decision.messageEn() == null
                ? "The live scan was not authorized."
                : decision.messageEn();
        return new NmapScanException(message, decision, null, null);
    }

    public static NmapScanException failed(String message, Throwable cause) {
        return new NmapScanException(message, cause);
    }

    /** Esec de proces cu cod specific ({@link #NMAP_NOT_FOUND}, {@link #NMAP_PERMISSION}). */
    public static NmapScanException failed(String errorCode, String message, Throwable cause) {
        return new NmapScanException(message, null, cause, errorCode);
    }

    public GuardDecision decision() {
        return decision;
    }

    /** Codul pentru scanarea "failed": NMAP_FAILED, NMAP_NOT_FOUND sau NMAP_PERMISSION; null la refuz guardrail. */
    public String errorCode() {
        return errorCode;
    }

    public boolean isGuardDenial() {
        return decision != null;
    }
}
