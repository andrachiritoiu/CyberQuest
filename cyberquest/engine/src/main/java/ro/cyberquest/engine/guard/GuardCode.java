package ro.cyberquest.engine.guard;

/**
 * Codurile de decizie ale ScopeGuard, in ordinea in care se verifica.
 * Codurile sunt parte din contractul API (le afiseaza D), nu le redenumi fara acordul echipei.
 */
public enum GuardCode {
    OK,
    /** Sintaxa invalida sau nume de gazda (acceptam doar IP-uri literale). */
    INVALID_TARGET,
    IPV6_NOT_SUPPORTED,
    /** Adresa nu este privata RFC1918. */
    PUBLIC_IP,
    /** Loopback, link-local, multicast, 0.0.0.0/8, broadcast. TODO(confirm cu D): cod separat de PUBLIC_IP. */
    RESERVED_IP,
    /** Prefix mai mare decat /24. */
    TOO_LARGE,
    /** Tinta nu este in subreteaua activa sau in allowlist. */
    OUT_OF_SCOPE,
    /** Reteaua activa nu este hotspot-ul echipei (exact "RSH-" + numele echipei), sau numele echipei lipseste. */
    NOT_TEAM_HOTSPOT,
    CONFIRM_REQUIRED
}
