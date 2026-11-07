package ro.cyberquest.app.api;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Set;
import java.util.concurrent.atomic.AtomicReference;

/**
 * GET/PUT /api/preferences. TODO(C13): salvare in tabela preferences din SQLite (acum doar in memorie).
 * PUT accepta campuri partiale; ce lipseste ramane neschimbat.
 */
@RestController
@RequestMapping("/api/preferences")
public class PreferencesController {

    public record Preferences(Integer notificationThreshold, String mode, String language) {
    }

    static final Preferences DEFAULTS = new Preferences(70, "family", "ro");
    private static final Set<String> MODES = Set.of("family", "enterprise");
    private static final Set<String> LANGUAGES = Set.of("ro", "en");

    private final AtomicReference<Preferences> current = new AtomicReference<>(DEFAULTS);

    @GetMapping
    public Preferences get() {
        return current.get();
    }

    @PutMapping
    public Preferences update(@RequestBody Preferences req) {
        Preferences old = current.get();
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
        Preferences updated = new Preferences(threshold, mode, language);
        current.set(updated);
        return updated;
    }
}
