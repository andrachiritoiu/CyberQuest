package ro.cyberquest.app.ai;

public record AiChatRequest(String message, String language, Challenge challenge) {
    public record Challenge(String kind, String id, String scope, String publicText) {
        @Override public String toString(){return "ChallengeContext[redacted]";}
    }
    @Override public String toString(){return "AiChatRequest[redacted]";}
}
