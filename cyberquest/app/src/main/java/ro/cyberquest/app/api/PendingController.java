package ro.cyberquest.app.api;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;

/** Endpoint-uri din contract care nu sunt gata: raspund 501 NOT_IMPLEMENTED, in formatul standard de eroare. */
@RestController
public class PendingController {

    /** TODO(C9): PDF cu OpenPDF + DejaVuSans. */
    @GetMapping("/api/reports/{id}")
    public void report(@PathVariable long id) {
        throw ApiException.notImplemented("raport PDF");
    }

    /** TODO(E6): asistentul pentru intrebari. */
    @PostMapping("/api/ask")
    public void ask() {
        throw ApiException.notImplemented("asistent");
    }
}
