package ro.cyberquest.engine.eml;

import java.util.List;

/**
 * Antetele relevante, decodate si curatate (text sigur, max. 200 de caractere pe camp).
 * In {@code subject} si {@code date}, URL-urile apar defanged fara cale, iar adresele de e-mail mascate.
 *
 * @param receivedHops numarul de antete Received
 * @param received     primele {@value EmlAnalyzer#MAX_RECEIVED_LISTED} salturi, in ordinea din fisier (cel mai recent primul)
 */
public record EmlHeaders(EmlAddress from, EmlAddress replyTo, EmlAddress returnPath, String subject, String date,
                         int receivedHops, List<EmlReceivedHop> received) {
    public EmlHeaders {
        received = List.copyOf(received);
    }
}
