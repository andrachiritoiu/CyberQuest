package ro.cyberquest.engine.eml;

/**
 * Un atasament. Continutul nu este decodat, salvat sau executat.
 *
 * @param filename     numele de fisier declarat, curatat (fara cale, fara caractere de control/bidi); poate fi null
 * @param declaredType tipul MIME declarat in mesaj (nu este verificat)
 * @param size         dimensiunea aproximativa in octeti, calculata fara decodare
 *                     (pentru base64: numarul de caractere base64 * 3 / 4)
 * @param risky        extensie care poate rula cod sau dubla extensie
 */
public record EmlAttachment(String filename, String declaredType, long size, boolean risky) {
}
