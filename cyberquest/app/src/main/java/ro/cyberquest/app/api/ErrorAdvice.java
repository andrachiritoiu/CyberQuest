package ro.cyberquest.app.api;

import jakarta.servlet.http.HttpServletRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.HttpMediaTypeNotSupportedException;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.multipart.MultipartException;
import org.springframework.web.multipart.support.MissingServletRequestPartException;
import org.springframework.web.servlet.resource.NoResourceFoundException;
import ro.cyberquest.app.eml.EmlService;

/** Toate erorile API ies in acelasi format. Fara stack trace in raspuns. */
@RestControllerAdvice
public class ErrorAdvice {

    private static final Logger log = LoggerFactory.getLogger(ErrorAdvice.class);

    @ExceptionHandler(ApiException.class)
    public ResponseEntity<ErrorResponse> api(ApiException e) {
        return ResponseEntity.status(e.status()).body(e.toResponse());
    }

    /** Analiza .eml (C12) are limita si mesajele ei; restul (importul nmap) ramane ca inainte. */
    private static boolean isEml(HttpServletRequest request) {
        return request != null && request.getRequestURI() != null && request.getRequestURI().startsWith("/api/eml/");
    }

    /** Cererea depaseste limita multipart a lui Tomcat (10 MB): ajunge aici inainte de controller. */
    @ExceptionHandler(MaxUploadSizeExceededException.class)
    public ResponseEntity<ErrorResponse> tooLarge(MaxUploadSizeExceededException e, HttpServletRequest request) {
        if (isEml(request)) {
            return api(EmlService.tooLarge());
        }
        return of(HttpStatus.PAYLOAD_TOO_LARGE, "FILE_TOO_LARGE",
                "Fișierul este prea mare. Limita este 10 MB.",
                "The file is too large. The limit is 10 MB.");
    }

    @ExceptionHandler({MissingServletRequestPartException.class, MultipartException.class})
    public ResponseEntity<ErrorResponse> missingFile(Exception e, HttpServletRequest request) {
        if (isEml(request)) {
            return api(EmlService.fileRequired());
        }
        return of(HttpStatus.BAD_REQUEST, "FILE_REQUIRED",
                "Alege un fișier XML de la nmap.",
                "Choose an nmap XML file.");
    }

    @ExceptionHandler({HttpMessageNotReadableException.class, MissingServletRequestParameterException.class,
            MethodArgumentTypeMismatchException.class})
    public ResponseEntity<ErrorResponse> badRequest(Exception e) {
        return of(HttpStatus.BAD_REQUEST, "BAD_REQUEST",
                "Cererea nu are formatul așteptat.",
                "The request does not have the expected format.");
    }

    @ExceptionHandler(HttpMediaTypeNotSupportedException.class)
    public ResponseEntity<ErrorResponse> mediaType(HttpMediaTypeNotSupportedException e) {
        return of(HttpStatus.UNSUPPORTED_MEDIA_TYPE, "UNSUPPORTED_MEDIA_TYPE",
                "Tipul de conținut nu este acceptat.",
                "Content type not supported.");
    }

    @ExceptionHandler(HttpRequestMethodNotSupportedException.class)
    public ResponseEntity<ErrorResponse> method(HttpRequestMethodNotSupportedException e) {
        return of(HttpStatus.METHOD_NOT_ALLOWED, "METHOD_NOT_ALLOWED",
                "Metoda HTTP nu este permisă aici.",
                "HTTP method not allowed here.");
    }

    @ExceptionHandler(NoResourceFoundException.class)
    public ResponseEntity<ErrorResponse> noResource(NoResourceFoundException e) {
        return of(HttpStatus.NOT_FOUND, "NOT_FOUND",
                "Resursa nu există.",
                "Resource not found.");
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ErrorResponse> internal(Exception e) {
        log.error("Eroare neasteptata", e);
        return of(HttpStatus.INTERNAL_SERVER_ERROR, "INTERNAL_ERROR",
                "A apărut o eroare internă. Încearcă din nou.",
                "An internal error occurred. Please try again.");
    }

    private static ResponseEntity<ErrorResponse> of(HttpStatus status, String code, String ro, String en) {
        return ResponseEntity.status(status).body(new ErrorResponse(code, ro, en));
    }
}
