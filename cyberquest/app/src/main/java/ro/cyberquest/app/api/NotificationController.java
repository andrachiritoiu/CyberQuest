package ro.cyberquest.app.api;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import ro.cyberquest.app.notifications.NotificationService;
import ro.cyberquest.app.notifications.NotificationService.Notification;

import java.util.List;

/** GET /api/notifications[?unread_only=true] si POST /api/notifications/{id}/read (C6). */
@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationService notifications;

    public NotificationController(NotificationService notifications) {
        this.notifications = notifications;
    }

    @GetMapping
    public List<Notification> list(@RequestParam(name = "unread_only", defaultValue = "false") boolean unreadOnly) {
        return notifications.list(unreadOnly);
    }

    @PostMapping("/{id}/read")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void markRead(@PathVariable long id) {
        notifications.markRead(id);
    }
}
