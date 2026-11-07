package ro.cyberquest.app.api;

import org.springframework.http.HttpStatus;

/** Eroare cu cod stabil pentru UI. O transforma ErrorAdvice in {error_code, message_ro, message_en}. */
public class ApiException extends RuntimeException {

    private final HttpStatus status;
    private final String errorCode;
    private final String messageRo;
    private final String messageEn;

    public ApiException(HttpStatus status, String errorCode, String messageRo, String messageEn) {
        super(errorCode + ": " + messageEn);
        this.status = status;
        this.errorCode = errorCode;
        this.messageRo = messageRo;
        this.messageEn = messageEn;
    }

    public static ApiException notFound(String what) {
        return new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND",
                "Nu am găsit " + what + ".", "Not found: " + what + ".");
    }

    public static ApiException notImplemented(String feature) {
        return new ApiException(HttpStatus.NOT_IMPLEMENTED, "NOT_IMPLEMENTED",
                "Funcția „" + feature + "” nu este gata încă.", "Feature \"" + feature + "\" is not ready yet.");
    }

    public static ApiException badRequest(String errorCode, String messageRo, String messageEn) {
        return new ApiException(HttpStatus.BAD_REQUEST, errorCode, messageRo, messageEn);
    }

    public HttpStatus status() {
        return status;
    }

    public ErrorResponse toResponse() {
        return new ErrorResponse(errorCode, messageRo, messageEn);
    }
}
