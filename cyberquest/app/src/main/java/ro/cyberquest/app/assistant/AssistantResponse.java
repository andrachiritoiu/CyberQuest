package ro.cyberquest.app.assistant;

/**
 * Raspunsul asistentului.
 *
 * @param source   "llm" (raspuns generat si verificat) sau "fallback" (reguli interne, fara LLM)
 * @param grounded true cand raspunsul se sprijina pe date din scanare; false cand scanarea nu poate raspunde
 */
public record AssistantResponse(String answer, String source, boolean grounded, long scanId) {
    public static final String SOURCE_LLM = "llm";
    public static final String SOURCE_FALLBACK = "fallback";

    /** Keep framework DEBUG logs free of the answer's scan evidence. JSON still contains the answer. */
    @Override
    public String toString() {
        return "AssistantResponse[scanId=" + scanId + ", source=" + source + ", grounded=" + grounded + "]";
    }
}
