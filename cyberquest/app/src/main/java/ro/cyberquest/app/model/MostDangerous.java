package ro.cyberquest.app.model;

/** Dispozitivul cel mai periculos si codul care se repara primul. Calculat de motor, nu de UI. */
public record MostDangerous(String ip, String code) {
}
