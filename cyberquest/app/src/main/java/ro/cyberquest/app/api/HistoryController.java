package ro.cyberquest.app.api;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/**
 * DELETE /api/history?confirm=true. Confirmarea utilizatorului este separata de antetul
 * X-CyberQuest-Confirm (care e doar protectie anti-CSRF, trimis mereu de UI).
 * TODO(C8): stergere in cascada din SQLite + VACUUM.
 */
@RestController
public class HistoryController {

    @DeleteMapping("/api/history")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteAll(@RequestParam(name = "confirm", defaultValue = "false") boolean confirm) {
        if (!confirm) {
            throw ApiException.badRequest("CONFIRM_REQUIRED",
                    "Confirmă că vrei să ștergi tot istoricul. Acțiunea nu poate fi anulată.",
                    "Confirm that you want to delete the whole history. This cannot be undone.");
        }
        // mock: nimic de sters inca
    }
}
