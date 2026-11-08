package ro.cyberquest.engine.eml;

import java.util.Comparator;
import java.util.Objects;

/**
 * Un indiciu (nu un verdict).
 *
 * @param evidence scurta, text sigur si "defanged" (domenii cu [.], hxxp://); poate fi null
 */
public record EmlClue(String code, EmlStrength strength, String evidence, String explanationRo,
                      String explanationEn) {

    /** Ordinea stabila din rezultat: strength descrescator, apoi code, apoi evidence. */
    public static final Comparator<EmlClue> ORDER = Comparator
            .comparing(EmlClue::strength, Comparator.reverseOrder())
            .thenComparing(EmlClue::code)
            .thenComparing(EmlClue::evidence, Comparator.nullsFirst(Comparator.naturalOrder()));

    public EmlClue {
        Objects.requireNonNull(code);
        Objects.requireNonNull(strength);
        Objects.requireNonNull(explanationRo);
        Objects.requireNonNull(explanationEn);
    }
}
