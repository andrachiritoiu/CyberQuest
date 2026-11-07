package ro.cyberquest.app.api;

import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** TODO(C6): notificari reale din diff, cu INSERT OR IGNORE si filtrate dupa prag. */
@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final MockData mock;

    public NotificationController(MockData mock) {
        this.mock = mock;
    }

    @GetMapping
    public JsonNode list() {
        return mock.load("notifications");
    }

    @PostMapping("/{id}/read")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void markRead(@PathVariable long id) {
        // mock: nimic de salvat inca
    }
}
