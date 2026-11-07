package ro.cyberquest.app.api;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import ro.cyberquest.app.prefs.PreferencesService;
import ro.cyberquest.app.prefs.PreferencesService.Preferences;

/** GET/PUT /api/preferences. PUT accepta campuri partiale; ce lipseste ramane neschimbat. */
@RestController
@RequestMapping("/api/preferences")
public class PreferencesController {

    private final PreferencesService preferences;

    public PreferencesController(PreferencesService preferences) {
        this.preferences = preferences;
    }

    @GetMapping
    public Preferences get() {
        return preferences.get();
    }

    @PutMapping
    public Preferences update(@RequestBody Preferences req) {
        return preferences.update(req);
    }
}
