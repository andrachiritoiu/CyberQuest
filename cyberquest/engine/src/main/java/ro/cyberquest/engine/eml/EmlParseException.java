package ro.cyberquest.engine.eml;

/**
 * Fisier .eml inutilizabil. Mesajul este tehnic (pentru log); utilizatorul primeste doar codul,
 * tradus de aplicatie in text RO/EN.
 */
public class EmlParseException extends Exception {
    private static final long serialVersionUID = 1L;

    /** Codurile stabile pe care le vede UI-ul (error_code). */
    public enum Code {
        /** Fisier gol sau doar spatii. */
        EML_EMPTY,
        /** Nu seamana a e-mail: fara antete valide, binar sau prea multe antete. */
        EML_INVALID,
        /** Peste {@link EmlAnalyzer#MAX_EML_BYTES}. */
        EML_TOO_LARGE
    }

    private final Code code;

    public EmlParseException(Code code, String message) {
        super(message);
        this.code = code;
    }

    public EmlParseException(Code code, String message, Throwable cause) {
        super(message, cause);
        this.code = code;
    }

    public Code code() {
        return code;
    }
}
