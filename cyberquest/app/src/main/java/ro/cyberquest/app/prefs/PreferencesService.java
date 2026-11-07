package ro.cyberquest.app.prefs;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ro.cyberquest.app.api.ApiException;

import java.util.HashMap;
import java.util.Map;
import java.util.Set;

/**
 * Preferintele locale, in tabela preferences (supravietuiesc repornirii; DELETE /api/history nu le sterge).
 * Valori implicite: prag de notificare 70, mod family, limba ro.
 */
@Service
public class PreferencesService {

    public record Preferences(Integer notificationThreshold, String mode, String language) {
    }

    public static final Preferences DEFAULTS = new Preferences(70, "family", "ro");

    private static final String THRESHOLD = "notification_threshold";
    private static final String MODE = "mode";
    private static final String LANGUAGE = "language";
    private static final Set<String> MODES = Set.of("family", "enterprise");
    private static final Set<String> LANGUAGES = Set.of("ro", "en");

    private final JdbcTemplate jdbc;

    public PreferencesService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public Preferences get() {
        Map<String, String> stored = new HashMap<>();
        jdbc.query("SELECT key, value FROM preferences", rs -> {
            stored.put(rs.getString("key"), rs.getString("value"));
        });
        Integer threshold = DEFAULTS.notificationThreshold();
        try {
            if (stored.containsKey(THRESHOLD)) {
                threshold = Integer.valueOf(stored.get(THRESHOLD));
            }
        } catch (NumberFormatException ignored) {
            // valoare corupta: ramane pragul implicit
        }
        // Set.of(...).contains(null) arunca NPE: verificam null explicit (preferinta inca nesalvata).
        String storedMode = stored.get(MODE);
        String storedLanguage = stored.get(LANGUAGE);
        String mode = storedMode != null && MODES.contains(storedMode) ? storedMode : DEFAULTS.mode();
        String language = storedLanguage != null && LANGUAGES.contains(storedLanguage)
                ? storedLanguage : DEFAULTS.language();
        return new Preferences(threshold, mode, language);
    }

    public int notificationThreshold() {
        return get().notificationThreshold();
    }

    /** Campuri partiale: ce lipseste ramane neschimbat. */
    @Transactional
    public Preferences update(Preferences req) {
        Preferences old = get();
        Integer threshold = req.notificationThreshold() != null ? req.notificationThreshold() : old.notificationThreshold();
        String mode = req.mode() != null ? req.mode() : old.mode();
        String language = req.language() != null ? req.language() : old.language();

        if (threshold < 0 || threshold > 100) {
            throw ApiException.badRequest("INVALID_PREFERENCE",
                    "Pragul de notificare trebuie să fie între 0 și 100.",
                    "The notification threshold must be between 0 and 100.");
        }
        if (!MODES.contains(mode)) {
            throw ApiException.badRequest("INVALID_PREFERENCE",
                    "Modul trebuie să fie „family” sau „enterprise”.",
                    "Mode must be \"family\" or \"enterprise\".");
        }
        if (!LANGUAGES.contains(language)) {
            throw ApiException.badRequest("INVALID_PREFERENCE",
                    "Limba trebuie să fie „ro” sau „en”.",
                    "Language must be \"ro\" or \"en\".");
        }
        put(THRESHOLD, String.valueOf(threshold));
        put(MODE, mode);
        put(LANGUAGE, language);
        return new Preferences(threshold, mode, language);
    }

    private void put(String key, String value) {
        jdbc.update("INSERT INTO preferences (key, value) VALUES (?, ?) "
                + "ON CONFLICT(key) DO UPDATE SET value = excluded.value", key, value);
    }
}
