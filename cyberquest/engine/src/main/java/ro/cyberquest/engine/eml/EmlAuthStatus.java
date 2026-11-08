package ro.cyberquest.engine.eml;

import java.util.Locale;

/**
 * Rezultatul SPF / DKIM / DMARC asa cum este scris in antete de serverele de e-mail.
 * Aplicatia nu verifica nimic singura (ar avea nevoie de DNS).
 */
public enum EmlAuthStatus {
    PASS,
    FAIL,
    SOFTFAIL,
    NEUTRAL,
    /** Antetul spune explicit "none" (de ex. domeniul nu are politica). */
    NONE,
    /** temperror / permerror. */
    ERROR,
    /** Valoare necunoscuta in antet. */
    UNKNOWN,
    /** Exista DKIM-Signature, dar niciun rezultat de verificare. */
    SIGNED_UNVERIFIED,
    /** Nu exista informatii in mesaj. */
    NOT_AVAILABLE;

    /** "pass", "fail", ..., "signed_unverified", "not_available". */
    public String wireName() {
        return name().toLowerCase(Locale.ROOT);
    }

    /** Doar rezultate efective (nu SIGNED_UNVERIFIED / NOT_AVAILABLE). */
    public boolean isResult() {
        return this != SIGNED_UNVERIFIED && this != NOT_AVAILABLE;
    }

    static EmlAuthStatus fromWord(String word) {
        if (word == null) {
            return UNKNOWN;
        }
        return switch (word.toLowerCase(Locale.ROOT)) {
            case "pass" -> PASS;
            case "fail", "hardfail" -> FAIL;
            case "softfail" -> SOFTFAIL;
            case "neutral" -> NEUTRAL;
            case "none" -> NONE;
            case "temperror", "permerror" -> ERROR;
            default -> UNKNOWN;
        };
    }
}
