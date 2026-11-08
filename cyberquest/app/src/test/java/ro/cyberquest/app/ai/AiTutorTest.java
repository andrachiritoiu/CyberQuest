package ro.cyberquest.app.ai;

import com.fasterxml.jackson.databind.*;
import com.cyberquest.engine.analysis.OfficialDetectionRules;
import com.sun.net.httpserver.HttpServer;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.Path;
import java.time.Duration;
import java.util.*;
import java.util.concurrent.*;
import org.junit.jupiter.api.*;
import org.springframework.http.converter.json.MappingJackson2HttpMessageConverter;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import ro.cyberquest.app.api.*;
import ro.cyberquest.app.content.ExplanationService;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/** Real HTTP transport against a local test server; no credentials or external calls. */
class AiTutorTest {
    ObjectMapper mapper=new ObjectMapper().setPropertyNamingStrategy(PropertyNamingStrategies.SNAKE_CASE);
    HttpServer server;
    ExecutorService executor;
    URI endpoint;
    List<JsonNode> requests=new CopyOnWriteArrayList<>();
    volatile int status=200;
    volatile String body="{\"choices\":[{\"message\":{\"content\":\"**Test-only hint**: compare the sender.\"}}]}";
    volatile long delay;
    ChallengeCatalog catalog;
    AiTutorService service;
    MockMvc mvc;
    @BeforeEach void setup() throws Exception {
        server=HttpServer.create(new InetSocketAddress("127.0.0.1",0),0);
        executor=Executors.newVirtualThreadPerTaskExecutor();server.setExecutor(executor);
        server.createContext("/chat",exchange->{
            requests.add(mapper.readTree(exchange.getRequestBody()));
            try{Thread.sleep(delay);}catch(InterruptedException e){Thread.currentThread().interrupt();}
            byte[] bytes=body.getBytes(StandardCharsets.UTF_8);
            try{exchange.sendResponseHeaders(status,bytes.length);exchange.getResponseBody().write(bytes);}finally{exchange.close();}
        });
        server.start();endpoint=URI.create("http://127.0.0.1:"+server.getAddress().getPort()+"/chat");
        catalog=new ChallengeCatalog(mapper,new ExplanationService(mapper,Path.of("..","content").toString()));
        service=new AiTutorService(client("test-only-key",Duration.ofSeconds(3)),catalog);
        mvc=MockMvcBuilders.standaloneSetup(new AiChatController(service,catalog)).setControllerAdvice(new ErrorAdvice())
                .setMessageConverters(new MappingJackson2HttpMessageConverter(mapper)).build();
    }
    @AfterEach void close(){server.stop(0);executor.shutdownNow();}
    GroqClient client(String key,Duration timeout){return new GroqClient(mapper,key,"test-model",timeout,endpoint);}
    AiChatRequest request(String message,AiChatRequest.Challenge c){return new AiChatRequest(message,"en",c);}
    AiChatRequest.Challenge challenge(String kind,String id){return new AiChatRequest.Challenge(kind,id,null,null);}
    JsonNode first(String kind) throws Exception {return mapper.readTree(getClass().getResourceAsStream("/ai/challenges.json")).path(kind).get(0);}
    void fails(String code,Runnable operation){assertEquals(code,assertThrows(ApiException.class,operation::run).toResponse().errorCode());}

    @Test void sendsRealGroqContractAndKeepsSecretsServerSide(){
        assertTrue(client("test-only-key",Duration.ofSeconds(3)).complete(List.of(new GroqClient.Message("user","hello"))).contains("hint"));
        JsonNode sent=requests.getFirst();
        assertEquals("test-model",sent.path("model").asText());
        assertEquals(400,sent.path("max_completion_tokens").asInt());
        assertEquals("hello",sent.path("messages").get(0).path("content").asText());
        assertFalse(sent.toString().contains("test-only-key"));
        assertFalse(new GroqClient.Message("user","secret").toString().contains("secret"));
    }
    @Test void providerErrorsNeverBecomeFakeAnswers(){
        fails("AI_NOT_CONFIGURED",()->client("",Duration.ofSeconds(1)).complete(List.of()));
        assertTrue(requests.isEmpty());
        status=401;fails("AI_PROVIDER_AUTH",()->client("test",Duration.ofSeconds(2)).complete(List.of()));
        status=429;fails("AI_PROVIDER_RATE_LIMIT",()->client("test",Duration.ofSeconds(2)).complete(List.of()));
        status=500;body="sensitive provider diagnostics";fails("AI_PROVIDER_ERROR",()->client("test",Duration.ofSeconds(2)).complete(List.of()));
        status=200;body="{}";fails("AI_UNAVAILABLE",()->client("test",Duration.ofSeconds(2)).complete(List.of()));
        body="not JSON";fails("AI_UNAVAILABLE",()->client("test",Duration.ofSeconds(2)).complete(List.of()));
    }
    @Test void providerTimeoutIsBounded(){
        delay=1000;fails("AI_TIMEOUT",()->client("test",Duration.ofMillis(100)).complete(List.of()));
    }
    @Test void currentDefaultModelUsesAReasoningBudgetWithoutExposingReasoning(){
        body="{\"choices\":[{\"message\":{\"content\":\"A small hint.\",\"reasoning\":\"private reasoning\"}}]}";
        var current=new GroqClient(mapper,"test-key","",Duration.ofSeconds(3),endpoint);
        assertEquals("A small hint.",current.complete(List.of(new GroqClient.Message("user","hint"))));
        var sent=requests.getLast();
        assertEquals("openai/gpt-oss-120b",sent.path("model").asText());
        assertEquals(2048,sent.path("max_completion_tokens").asInt());
        assertEquals("low",sent.path("reasoning_effort").asText());
        assertFalse(sent.path("include_reasoning").asBoolean(true));
        assertFalse(sent.has("reasoning_format"));
    }
    @Test void retiredModelsGetActionableErrorsWithoutProviderDiagnostics(){
        status=400;
        for(String code:List.of("model_decommissioned","model_not_found","model_permission_blocked")){
            body="{\"error\":{\"code\":\""+code+"\",\"message\":\"sensitive provider diagnostics\"}}";
            var error=assertThrows(ApiException.class,()->client("test",Duration.ofSeconds(3)).complete(List.of()));
            assertEquals("AI_MODEL_UNAVAILABLE",error.toResponse().errorCode());
            assertFalse(error.getMessage().contains("sensitive"));
            assertTrue(error.toResponse().messageRo().contains("GROQ_MODEL"));
        }
    }
    @Test void authoritativePublicContextNeverIncludesGradingMaterial() throws Exception {
        for(String kind:List.of("phishing","password","awareness")){
            var data=mapper.readTree(getClass().getResourceAsStream("/ai/challenges.json")).path(kind);
            for(var row:data){
                for(String lang:List.of("ro","en")){
                    String json=catalog.resolve(challenge(kind,row.path("id").asText()),lang).json();
                    for(String hidden:List.of("correctOptionId","explanation","clues","indicators","recommendation","\"answer\""))assertFalse(json.contains(hidden),json);
                }
                String answer=row.path(kind.equals("phishing")?"answer":"correctOptionId").asText();
                var evaluated=catalog.evaluate(kind,row.path("id").asText(),answer);
                assertTrue(evaluated.path("correct").asBoolean());
                assertFalse(evaluated.path("explanation").path("ro").asText().isBlank());
                assertFalse(evaluated.path("explanation").path("en").asText().isBlank());
            }
        }
        assertTrue(requests.isEmpty());
    }
    @Test void separatesHistoriesByChallengeGlobalAndSessionAndClear() throws Exception {
        var session=new MockHttpSession();
        var a=challenge("phishing",first("phishing").path("id").asText());
        var b=challenge("password",first("password").path("id").asText());
        assertEquals(1,service.chat(session,request("unique-A",a)).turn());
        assertEquals(1,service.chat(session,request("unique-B",b)).turn());
        assertFalse(requests.getLast().toString().contains("unique-A"));
        service.chat(session,request("global-question",null));
        assertFalse(requests.getLast().toString().contains("unique-A"));
        assertEquals(2,service.chat(session,request("follow-up-A",a)).turn());
        assertTrue(requests.getLast().toString().contains("unique-A"));
        assertFalse(requests.getLast().toString().contains("unique-B"));
        service.clear(session,request(null,a));
        assertEquals(1,service.chat(session,request("new-A",a)).turn());
        assertFalse(requests.getLast().toString().contains("unique-A"));
        assertEquals(2,service.chat(session,request("follow-up-B",b)).turn());
        assertEquals(1,service.chat(new MockHttpSession(),request("other-session",b)).turn());
    }
    @Test void boundsHistoryAndRateLimits(){
        var session=new MockHttpSession();
        for(int i=0;i<12;i++)service.chat(session,request("message-"+i,null));
        assertEquals(15,requests.getLast().path("messages").size()); // system + context + 12 history + new user
        assertFalse(requests.getLast().toString().contains("message-0\""));
        fails("AI_BUSY",()->service.chat(session,request("too-many",null)));
    }
    @Test void invalidRequestsDoNotReachProvider(){
        var session=new MockHttpSession();
        fails("INVALID_AI_REQUEST",()->service.chat(session,request(" ",null)));
        fails("INVALID_AI_REQUEST",()->service.chat(session,request("x".repeat(2001),null)));
        fails("INVALID_AI_REQUEST",()->service.chat(session,new AiChatRequest("hello","xx",null)));
        fails("INVALID_AI_CONTEXT",()->service.chat(session,request("hint",challenge("phishing","unknown"))));
        fails("AI_SECRET_DETECTED",()->service.chat(session,request("my password is secret123",null)));
        fails("AI_SECRET_DETECTED",()->service.chat(session,request("gsk_1234567890abcdef",null)));
        assertTrue(requests.isEmpty());
    }
    @Test void everyDetectionLessonIsAvailableWithoutInventingScanEvidence(){
        for(var code:OfficialDetectionRules.values()){
            var context=catalog.resolve(challenge("mission",code.name()),"ro");
            assertTrue(context.json().contains("No selected-scan observations"));
            assertFalse(context.json().contains("scan_id"));
        }
    }
    @Test void controllerUsesExistingSnakeCaseContractAndRecordsOnlyRealAttempts() throws Exception {
        var session=new MockHttpSession();
        var row=first("password");String id=row.path("id").asText();
        mvc.perform(post("/api/practice/password/"+id+"/attempt").session(session).contentType("application/json")
                .content("{\"option_id\":\"invalid\"}" )).andExpect(status().isBadRequest());
        assertNull(session.getAttribute("ai.attempt.password:"+id));
        mvc.perform(post("/api/practice/password/"+id+"/attempt").session(session).contentType("application/json")
                .content(mapper.writeValueAsString(Map.of("option_id",row.path("options").get(0).path("id").asText()))))
                .andExpect(status().isOk()).andExpect(header().string("Cache-Control","no-store"));
        mvc.perform(post("/api/ai/chat").session(session).contentType("application/json")
                .content(mapper.writeValueAsString(request("hint",challenge("password",id)))))
                .andExpect(status().isOk()).andExpect(jsonPath("$.context_id").exists())
                .andExpect(jsonPath("$.answer").doesNotExist()).andExpect(jsonPath("$.turn").value(1));
        assertTrue(requests.getLast().path("messages").get(0).path("content").asText().contains("graded attempt for this challenge: true"));
        mvc.perform(post("/api/ai/clear").session(session).contentType("application/json")
                .content(mapper.writeValueAsString(new AiChatRequest(null,"en",challenge("password",id)))))
                .andExpect(status().isNoContent());
    }
}
