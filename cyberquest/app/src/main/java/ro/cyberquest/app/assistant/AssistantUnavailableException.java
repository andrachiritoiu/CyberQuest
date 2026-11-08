package ro.cyberquest.app.assistant;

/** Providerul LLM nu a dat un raspuns folosibil. Mesajul nu contine niciodata cheia sau continutul scanarii. */
public class AssistantUnavailableException extends RuntimeException {
    public AssistantUnavailableException(String reason) {
        super(reason);
    }

    public AssistantUnavailableException(String reason, Throwable cause) {
        super(reason, cause);
    }
}
