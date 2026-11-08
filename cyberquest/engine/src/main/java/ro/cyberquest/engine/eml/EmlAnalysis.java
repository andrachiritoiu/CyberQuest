package ro.cyberquest.engine.eml;

import java.util.List;
import java.util.Objects;

/**
 * Rezultatul analizei unui .eml: INDICII, nu verdict. Intentionat nu exista un camp
 * "este phishing" si nici un scor de risc unic.
 *
 * <p>Nu contine corpul mesajului, URL-uri complete, adrese de e-mail complete sau continutul atasamentelor.
 * Tot textul este curatat (fara caractere de control) si limitat ca lungime. Instanta este imutabila.
 *
 * @param clues       sortate dupa {@link EmlClue#ORDER}
 * @param limitations mereu cel putin cele 4 limitari de baza, apoi limitarile aparute la analiza
 */
public record EmlAnalysis(EmlHeaders headers, EmlAuthentication authentication, List<EmlClue> clues,
                          List<EmlLink> links, List<EmlAttachment> attachments, List<EmlLimitation> limitations) {
    public EmlAnalysis {
        Objects.requireNonNull(headers);
        Objects.requireNonNull(authentication);
        clues = List.copyOf(clues);
        links = List.copyOf(links);
        attachments = List.copyOf(attachments);
        limitations = List.copyOf(limitations);
    }
}
