package ro.cyberquest.engine.eml;

import java.util.Locale;

/** Cat de puternic este un indiciu. Nu este un scor si nu se aduna. */
public enum EmlStrength {
    LOW, MEDIUM, HIGH;

    /** "low" | "medium" | "high". */
    public String wireName() {
        return name().toLowerCase(Locale.ROOT);
    }
}
