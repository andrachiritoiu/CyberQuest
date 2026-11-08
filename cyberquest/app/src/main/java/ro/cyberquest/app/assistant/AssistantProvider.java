package ro.cyberquest.app.assistant;

/**
 * Sursa unui raspuns. Findings, severitatile si scorul sunt deja calculate de motor: un provider doar le citeste
 * din {@link EvidenceContext} si nu le poate schimba.
 */
public interface AssistantProvider {

    /** Un raspuns si daca se sprijina pe dovezi din scanare. */
    record Answer(String text, boolean grounded) {
        @Override
        public String toString() {
            return "Answer[grounded=" + grounded + "]";
        }
    }

    /** False cand providerul nu poate fi folosit acum (ex. lipseste cheia sau e dezactivat). */
    boolean available();

    /**
     * @throws AssistantUnavailableException la eroare de retea, timeout, refuz sau raspuns gol; apelantul
     *                                       trece atunci la raspunsul din reguli interne
     */
    Answer answer(EvidenceContext context, String question, String language);
}
