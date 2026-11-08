package ro.cyberquest.engine.eml;

import java.util.Objects;

/**
 * SPF / DKIM / DMARC din antetele Authentication-Results, Received-SPF si DKIM-Signature.
 * {@link EmlAuthStatus#NOT_AVAILABLE} = mesajul nu are informatii; nu se presupune nimic.
 */
public record EmlAuthentication(EmlAuthStatus spf, EmlAuthStatus dkim, EmlAuthStatus dmarc) {
    public EmlAuthentication {
        Objects.requireNonNull(spf);
        Objects.requireNonNull(dkim);
        Objects.requireNonNull(dmarc);
    }

    /** Exista cel putin un rezultat efectiv (pass/fail/...) in antete. */
    public boolean hasAnyResult() {
        return spf.isResult() || dkim.isResult() || dmarc.isResult();
    }
}
