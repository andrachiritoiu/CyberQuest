package ro.cyberquest.engine.guard;

/**
 * Rezultatul ScopeGuard. {@code normalizedTarget} este reteaua in forma canonica
 * (ex. "192.168.1.0/24" sau "192.168.1.5/32") si este singura valoare care poate
 * ajunge la nmap; este null daca tinta a fost refuzata.
 */
public record GuardDecision(boolean allowed, GuardCode code, String normalizedTarget,
                            String messageRo, String messageEn) {

    static GuardDecision allow(String normalizedTarget) {
        return new GuardDecision(true, GuardCode.OK, normalizedTarget,
                "Ținta este permisă: " + normalizedTarget + ".",
                "Target is allowed: " + normalizedTarget + ".");
    }

    static GuardDecision deny(GuardCode code, String messageRo, String messageEn) {
        return new GuardDecision(false, code, null, messageRo, messageEn);
    }
}
