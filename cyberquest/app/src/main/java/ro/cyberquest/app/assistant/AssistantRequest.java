package ro.cyberquest.app.assistant;

import com.fasterxml.jackson.annotation.JsonAlias;

/** POST /api/assistant/ask: {scan_id, question, language}. */
public record AssistantRequest(@JsonAlias("scanId") Long scanId, String question, String language) {
    /** Spring may describe request objects at DEBUG level; never expose the question there. */
    @Override
    public String toString() {
        return "AssistantRequest[scanId=" + scanId + "]";
    }
}
