package ro.cyberquest.app.api;

/** Formatul unic de eroare: {"error_code", "message_ro", "message_en"}. */
public record ErrorResponse(String errorCode, String messageRo, String messageEn) {
}
