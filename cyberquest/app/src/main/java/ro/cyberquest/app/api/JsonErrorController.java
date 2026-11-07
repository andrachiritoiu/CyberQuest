package ro.cyberquest.app.api;

import jakarta.servlet.RequestDispatcher;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.boot.web.servlet.error.ErrorController;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Inlocuieste pagina de eroare implicita Spring ("Whitelabel Error Page") pe /error.
 * Erorile oprite inainte de controllere (ex. respinse de Tomcat) si accesul direct la /error primesc acelasi
 * format ca restul API-ului: {error_code, message_ro, message_en}, fara stack trace, ora sau detalii de server.
 */
@RestController
public class JsonErrorController implements ErrorController {

    @RequestMapping("/error")
    public ResponseEntity<ErrorResponse> error(HttpServletRequest request) {
        Object code = request.getAttribute(RequestDispatcher.ERROR_STATUS_CODE);
        // Acces direct la /error, fara o eroare in spate: resursa nu exista.
        HttpStatus status = code instanceof Integer c ? HttpStatus.resolve(c) : HttpStatus.NOT_FOUND;
        if (status == null || !status.isError()) {
            status = HttpStatus.INTERNAL_SERVER_ERROR;
        }
        ErrorResponse body = switch (status) {
            case BAD_REQUEST -> new ErrorResponse("BAD_REQUEST",
                    "Cererea nu are formatul așteptat.", "The request does not have the expected format.");
            case FORBIDDEN -> new ErrorResponse("FORBIDDEN",
                    "Cererea a fost blocată.", "The request was blocked.");
            case NOT_FOUND -> new ErrorResponse("NOT_FOUND", "Resursa nu există.", "Resource not found.");
            case METHOD_NOT_ALLOWED -> new ErrorResponse("METHOD_NOT_ALLOWED",
                    "Metoda HTTP nu este permisă aici.", "HTTP method not allowed here.");
            case PAYLOAD_TOO_LARGE -> new ErrorResponse("FILE_TOO_LARGE",
                    "Fișierul este prea mare. Limita este 10 MB.", "The file is too large. The limit is 10 MB.");
            case UNSUPPORTED_MEDIA_TYPE -> new ErrorResponse("UNSUPPORTED_MEDIA_TYPE",
                    "Tipul de conținut nu este acceptat.", "Content type not supported.");
            default -> status.is4xxClientError()
                    ? new ErrorResponse("BAD_REQUEST", "Cererea nu a putut fi procesată.", "The request could not be processed.")
                    : new ErrorResponse("INTERNAL_ERROR", "A apărut o eroare internă. Încearcă din nou.",
                    "An internal error occurred. Please try again.");
        };
        return ResponseEntity.status(status).contentType(MediaType.APPLICATION_JSON).body(body);
    }
}
