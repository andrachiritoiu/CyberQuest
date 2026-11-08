package ro.cyberquest.engine.eml;

/**
 * O adresa de e-mail fara partea locala completa: {@code masked} = prima litera + "***@" + domeniu
 * (ex. {@code a***@example.com}). Adresa completa nu se pastreaza nicaieri in rezultat.
 *
 * @param masked adresa mascata, text sigur (fara caractere de control, max. 200 + masca)
 * @param domain domeniul, cu litere mici
 */
public record EmlAddress(String masked, String domain) {
}
