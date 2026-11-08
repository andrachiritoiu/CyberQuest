package ro.cyberquest.app.ai;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.net.URI;
import java.net.http.*;
import java.time.Duration;
import java.util.*;
import java.util.concurrent.*;
import org.springframework.beans.factory.annotation.*;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import ro.cyberquest.app.api.ApiException;

@Component
public class GroqClient {
    public record Message(String role,String content) {
        @Override public String toString(){return "ChatMessage[redacted]";}
    }
    private final ObjectMapper mapper;
    private final String key,model;
    private final Duration timeout;
    private final URI endpoint;
    private final HttpClient http=HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();
    @Autowired
    public GroqClient(ObjectMapper mapper,@Value("${GROQ_API_KEY:}")String key,
                      @Value("${GROQ_MODEL:openai/gpt-oss-120b}")String model,
                      @Value("${cyberquest.ai.timeout-seconds:25}")int timeout){
        this(mapper,key,model,Duration.ofSeconds(Math.max(1,Math.min(timeout,60))),URI.create("https://api.groq.com/openai/v1/chat/completions"));
    }
    GroqClient(ObjectMapper mapper,String key,String model,Duration timeout,URI endpoint){
        this.mapper=mapper;this.key=key.trim();this.model=model.isBlank()?"openai/gpt-oss-120b":model.trim();this.timeout=timeout;this.endpoint=endpoint;
    }
    public String complete(List<Message> messages){
        if(key.isEmpty())throw failure(HttpStatus.SERVICE_UNAVAILABLE,"AI_NOT_CONFIGURED",
                "Asistentul AI nu este configurat. Administratorul trebuie să seteze GROQ_API_KEY pe server.",
                "AI is not configured. Set GROQ_API_KEY on the backend and restart it.");
        CompletableFuture<HttpResponse<String>> future=null;
        try{
            // Maps avoid the application's snake_case strategy changing Groq protocol fields.
            var body=new HashMap<String,Object>();
            body.put("model",model);
            body.put("messages",messages.stream().map(m->Map.of("role",m.role(),"content",m.content())).toList());
            body.put("temperature",0.35);body.put("stream",false);
            boolean gptOss=Set.of("openai/gpt-oss-120b","openai/gpt-oss-20b").contains(model);
            // Reasoning tokens share the completion budget. Return only the learner-facing answer.
            body.put("max_completion_tokens",gptOss?2048:400);
            if(gptOss){body.put("reasoning_effort","low");body.put("include_reasoning",false);}
            var request=HttpRequest.newBuilder(endpoint).timeout(timeout).header("Authorization","Bearer "+key)
                    .header("Content-Type","application/json").POST(HttpRequest.BodyPublishers.ofByteArray(mapper.writeValueAsBytes(body))).build();
            future=http.sendAsync(request,HttpResponse.BodyHandlers.ofString());
            var result=future.get(timeout.toMillis(),TimeUnit.MILLISECONDS);
            if(result.statusCode()==429)throw failure(HttpStatus.TOO_MANY_REQUESTS,"AI_PROVIDER_RATE_LIMIT","Serviciul AI este ocupat. Așteaptă înainte să reîncerci.","The AI provider is rate-limiting requests. Wait before retrying.");
            if(result.statusCode()==401||result.statusCode()==403)throw failure(HttpStatus.SERVICE_UNAVAILABLE,"AI_PROVIDER_AUTH","Configurația accesului la AI trebuie verificată pe server.","The backend's Groq API key or permissions need checking.");
            if(result.statusCode()<200||result.statusCode()>=300){
                // Inspect only allowlisted codes; never return raw provider diagnostics or request data.
                String code="";
                if(result.body().length()<=32768){
                    try{code=mapper.readTree(result.body()).path("error").path("code").asText();}
                    catch(Exception ignored){ /* Preserve generic error handling for malformed bodies. */ }
                }
                if(Set.of("model_decommissioned","model_not_found","model_permission_blocked").contains(code))
                    throw failure(HttpStatus.SERVICE_UNAVAILABLE,"AI_MODEL_UNAVAILABLE",
                            "Modelul AI configurat nu este disponibil pentru acest cont. Setează GROQ_MODEL=openai/gpt-oss-120b sau un model permis în contul Groq și repornește serverul.",
                            "The configured AI model is unavailable for this account. Set GROQ_MODEL=openai/gpt-oss-120b or a model allowed by your Groq account and restart the backend.");
            }
            if(result.statusCode()<200||result.statusCode()>=300)throw failure(HttpStatus.BAD_GATEWAY,"AI_PROVIDER_ERROR","Serviciul AI nu a putut răspunde. Reîncearcă mai târziu.","The AI provider could not respond. Retry later or check the configured model.");
            if(result.body().length()>32768)throw new IllegalStateException();
            var json=mapper.readTree(result.body());
            var content=json.path("choices").path(0).path("message").path("content");
            if(!content.isTextual()||content.asText().isBlank()||content.asText().length()>8000)throw new IllegalStateException();
            return content.asText();
        }catch(ApiException e){throw e;}
        catch(TimeoutException e){if(future!=null)future.cancel(true);throw timedOut();}
        catch(ExecutionException e){
            if(e.getCause() instanceof HttpTimeoutException)throw timedOut();
            throw failure(HttpStatus.BAD_GATEWAY,"AI_UNAVAILABLE","Nu se poate contacta serviciul AI.","The AI provider is unavailable or returned an invalid response.");
        }
        catch(InterruptedException e){if(future!=null)future.cancel(true);Thread.currentThread().interrupt();throw failure(HttpStatus.SERVICE_UNAVAILABLE,"AI_INTERRUPTED","Cererea AI a fost întreruptă.","The AI request was interrupted.");}
        catch(Exception e){throw failure(HttpStatus.BAD_GATEWAY,"AI_UNAVAILABLE","Nu se poate contacta serviciul AI.","The AI provider is unavailable or returned an invalid response.");}
    }
    private ApiException failure(HttpStatus status,String code,String ro,String en){return new ApiException(status,code,ro,en);}
    private ApiException timedOut(){return failure(HttpStatus.GATEWAY_TIMEOUT,"AI_TIMEOUT","Serviciul AI a răspuns prea lent. Reîncearcă.","The AI request timed out. Try again.");}
}
