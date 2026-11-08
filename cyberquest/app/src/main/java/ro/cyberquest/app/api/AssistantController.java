package ro.cyberquest.app.api;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import ro.cyberquest.app.assistant.AssistantRequest;
import ro.cyberquest.app.assistant.AssistantResponse;
import ro.cyberquest.app.assistant.AssistantService;

/**
 * POST /api/assistant/ask (FR-12). Acelasi model de acces ca /api/scans/{id}: doar localhost
 * (LocalhostGuardFilter) si antetul X-CyberQuest-Confirm la POST; nu expune mai mult decat API-ul de scanari.
 */
@RestController
public class AssistantController {
    private final AssistantService assistant;

    public AssistantController(AssistantService assistant) {
        this.assistant = assistant;
    }

    @PostMapping("/api/assistant/ask")
    public AssistantResponse ask(@RequestBody(required = false) AssistantRequest request, HttpServletRequest http) {
        return assistant.ask(request, http.getRemoteAddr());
    }
}
