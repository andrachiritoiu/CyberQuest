package ro.cyberquest.app.api;

import java.security.Principal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import ro.cyberquest.app.ask.AskRequest;
import ro.cyberquest.app.ask.AskResponse;
import ro.cyberquest.app.ask.AskService;

@RestController
public class AskController {
    private final AskService assistant;

    public AskController(AskService assistant) {
        this.assistant = assistant;
    }

    @PostMapping("/api/ask")
    public AskResponse ask(@RequestBody AskRequest request, Principal user) {
        return assistant.ask(user, request);
    }
}
