package ro.cyberquest.app.assistant;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.net.http.HttpTimeoutException;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.function.Supplier;

/**
 * Claude prin Messages API (HTTP direct, fara dependente noi). Cheia vine DOAR din variabila de mediu
 * (implicit ANTHROPIC_API_KEY) si nu este pusa in log-uri, exceptii sau raspunsuri.
 *
 * <p>Orice problema (cheie lipsa, retea, timeout, HTTP != 200, refuz, raspuns trunchiat sau gol) devine
 * {@link AssistantUnavailableException}, iar serviciul raspunde atunci din reguli interne.
 */
@Component("llmAssistantProvider")
public class AnthropicProvider implements AssistantProvider {

    static final String API_VERSION = "2026-10-21";
    static final String FALLBACK_BETA = "server-side-fallback-2026-07-01";

    private final boolean enabled;
    private final String model;
    private final String effort;
    private final int maxTokens;
    private final Duration timeout;
    private final URI endpoint;
    private final boolean serverFallback;
    private final Supplier<String> apiKey;
    private final HttpClient http;
    private final ObjectMapper json = new ObjectMapper();
    private final String systemPrompt;

    @Autowired
    public AnthropicProvider(@Value("${cyberquest.assistant.enabled:true}") boolean enabled,
                             @Value("${cyberquest.assistant.model:claude-opus-5-5}") String model,
                             @Value("${cyberquest.assistant.effort:low}") String effort,
                             @Value("${cyberquest.assistant.max-tokens:4096}") int maxTokens,
                             @Value("${cyberquest.assistant.timeout-seconds:25}") int timeoutSeconds,
                             @Value("${cyberquest.assistant.base-url:https://api.anthropic.com}") String baseUrl,
                             @Value("${cyberquest.assistant.server-fallback:true}") boolean serverFallback,
                             @Value("${cyberquest.assistant.api-key-env:ANTHROPIC_API_KEY}") String apiKeyEnv) {
        this(enabled, model, effort, maxTokens, Duration.ofSeconds(timeoutSeconds), URI.create(baseUrl),
                serverFallback, () -> System.getenv(apiKeyEnv),
                HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build());
    }

    AnthropicProvider(boolean enabled, String model, String effort, int maxTokens, Duration timeout, URI baseUrl,
                      boolean serverFallback, Supplier<String> apiKey, HttpClient http) {
        this.enabled = enabled;
        this.model = model;
        this.effort = effort;
        this.maxTokens = maxTokens;
        this.timeout = timeout;
        this.endpoint = baseUrl.resolve("/v1/messages");
        this.serverFallback = serverFallback;
        this.apiKey = apiKey;
        this.http = http;
        this.systemPrompt = loadSystemPrompt();
    }

    @Override
    public boolean available() {
        String key = apiKey.get();
        return enabled && key != null && !key.isBlank();
    }

    @Override
    public Answer answer(EvidenceContext context, String question, String language) {
        String key = apiKey.get();
        if (!enabled || key == null || key.isBlank()) {
            throw new AssistantUnavailableException("LLM disabled or API key not set");
        }
        HttpResponse<String> response;
        try {
            HttpRequest.Builder request = HttpRequest.newBuilder(endpoint)
                    .timeout(timeout)
                    .header("content-type", "application/json")
                    .header("anthropic-version", API_VERSION)
                    .header("x-api-key", key)
                    .POST(HttpRequest.BodyPublishers.ofString(requestBody(context, question, language), StandardCharsets.UTF_8));
            if (serverFallback) {
                request.header("anthropic-beta", FALLBACK_BETA);
            }
            response = http.send(request.build(), HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
        } catch (HttpTimeoutException e) {
            throw new AssistantUnavailableException("LLM request timed out");
        } catch (IOException e) {
            throw new AssistantUnavailableException("LLM request failed: " + e.getClass().getSimpleName());
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new AssistantUnavailableException("LLM request interrupted");
        } catch (RuntimeException e) {
            throw new AssistantUnavailableException("LLM request could not be built or sent");
        }
        if (response.statusCode() != 200) {
            // Doar codul: corpul erorii nu se logheaza (poate reflecta date din cerere).
            throw new AssistantUnavailableException("LLM HTTP status " + response.statusCode());
        }
        try {
            Answer answer = parse(response.body());
            if (answer.text().contains(key)) {
                throw new AssistantUnavailableException("LLM response contains protected data");
            }
            return answer;
        } catch (AssistantUnavailableException e) {
            throw e;
        } catch (RuntimeException e) {
            throw new AssistantUnavailableException("LLM response is invalid");
        }
    }

    /** Corpul cererii (pachet-privat pentru teste: verifica exact ce date pleaca spre LLM). */
    String requestBody(EvidenceContext context, String question, String language) {
        ObjectNode body = json.createObjectNode();
        body.put("model", model);
        body.put("max_tokens", maxTokens);
        body.put("system", systemPrompt);
        body.putObject("output_config").put("effort", effort);
        if (serverFallback) {
            body.put("fallbacks", "default");
        }
        ObjectNode message = body.putArray("messages").addObject();
        message.put("role", "user");
        String content = userContent(context, question, language);
        String key = apiKey.get();
        if (key != null && !key.isBlank()) content = content.replace(key, "[redacted]");
        message.put("content", content);
        return body.toString();
    }

    String userContent(EvidenceContext context, String question, String language) {
        String cleanQuestion = EvidenceContext.untrusted(question, AssistantService.MAX_QUESTION);
        return "Answer language: " + ("ro".equals(language) ? "ro" : "en") + "\n\n"
                + context.render(json) + "\n\n"
                + "Question from the person (answer only from the evidence above):\n" + cleanQuestion;
    }

    private Answer parse(String body) {
        JsonNode root;
        try {
            root = json.readTree(body);
        } catch (IOException e) {
            throw new AssistantUnavailableException("LLM response is not JSON");
        }
        String stop = root.path("stop_reason").asText("");
        if ("refusal".equals(stop)) {
            throw new AssistantUnavailableException("LLM refused");
        }
        if ("max_tokens".equals(stop)) {
            throw new AssistantUnavailableException("LLM answer truncated");
        }
        StringBuilder text = new StringBuilder();
        for (JsonNode block : root.path("content")) {
            if ("text".equals(block.path("type").asText())) {
                if (!text.isEmpty()) {
                    text.append('\n');
                }
                text.append(block.path("text").asText());
            }
        }
        String answer = text.toString().strip();
        if (answer.isEmpty()) {
            throw new AssistantUnavailableException("LLM returned no text");
        }
        return new Answer(answer, true);
    }

    private static String loadSystemPrompt() {
        try {
            return new ClassPathResource("assistant/system-prompt.txt").getContentAsString(StandardCharsets.UTF_8).strip();
        } catch (IOException e) {
            throw new IllegalStateException("assistant/system-prompt.txt is missing", e);
        }
    }

    String model() {
        return model;
    }

}
