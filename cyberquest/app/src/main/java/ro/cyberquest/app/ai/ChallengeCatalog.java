package ro.cyberquest.app.ai;

import com.fasterxml.jackson.databind.*;
import com.fasterxml.jackson.databind.node.*;
import com.cyberquest.engine.analysis.OfficialDetectionRules;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.*;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;
import ro.cyberquest.app.api.ApiException;
import ro.cyberquest.app.content.ExplanationService;

@Component
public class ChallengeCatalog {
    private final ObjectMapper mapper;
    private final JsonNode catalog;
    private final ExplanationService explanations;
    private static final Set<String> PUBLIC = Set.of("id","format","sender","senderDetail","subject","content","topic","question","options","category","channel","message");
    public record Context(String key,String json) { }
    public record Attempt(String optionId) {
        @Override public String toString(){return "PracticeAttempt[redacted]";}
    }
    public ChallengeCatalog(ObjectMapper mapper,ExplanationService explanations) throws Exception {
        this.mapper=mapper;this.explanations=explanations;
        try(var input=new ClassPathResource("ai/challenges.json").getInputStream()) {
            catalog=mapper.readTree(input);
        }
    }
    private JsonNode item(String kind,String id){
        if(!Set.of("phishing","password","awareness").contains(kind))throw invalid();
        for(var row:catalog.path(kind))if(id.equals(row.path("id").asText()))return row;
        throw invalid();
    }
    private ApiException invalid(){return ApiException.badRequest("INVALID_AI_CONTEXT","Contextul provocării nu este disponibil.","Challenge context is unavailable.");}
    public Context resolve(AiChatRequest.Challenge requested,String lang) {
        if(requested==null)return new Context("global","No challenge is selected. General cybersecurity tutoring only.");
        if(requested.kind()==null||requested.id()==null||!requested.id().matches("[A-Za-z0-9_-]{1,80}")
                ||(requested.scope()!=null&&!requested.scope().matches("[A-Za-z0-9_.:|/=-]{0,180}")))throw invalid();
        ObjectNode publicData=mapper.createObjectNode();
        publicData.put("kind",requested.kind());publicData.put("id",requested.id());
        String fingerprint="";
        if("mission".equals(requested.kind())){
            try{OfficialDetectionRules.valueOf(requested.id());}catch(IllegalArgumentException e){throw invalid();}
            var content=explanations.get(requested.id(),lang);
            if(content.fallback())throw invalid();
            publicData.put("title",content.title());publicData.put("description",content.explanation());
            publicData.put("scopeNotice","Educational detection-code lesson only. No selected-scan observations are supplied; do not infer any device, open port, service or vulnerability.");
        }else if("message".equals(requested.kind())){
            if(!Set.of("senior-message","email-analysis").contains(requested.id())||requested.publicText()==null
                    ||requested.publicText().isBlank()||requested.publicText().length()>4000)throw invalid();
            publicData.put("visibleUnverifiedMessage",requested.publicText());
            publicData.put("scopeNotice","User-supplied visible text, not authenticated sender information or a verified security finding.");
            try{fingerprint=HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(requested.publicText().getBytes(StandardCharsets.UTF_8)));}
            catch(Exception e){throw new IllegalStateException(e);}
        }else{
            JsonNode row=item(requested.kind(),requested.id());
            row.fields().forEachRemaining(field->{
                if(PUBLIC.contains(field.getKey()))publicData.set(field.getKey(),localize(field.getValue(),lang));
            });
            publicData.put("scopeNotice","Fictional public practice challenge. No hidden solution or grading material is included.");
        }
        return new Context(requested.kind()+":"+requested.id()+":"+Objects.toString(requested.scope(),"")+":"+fingerprint,publicData.toString());
    }
    private JsonNode localize(JsonNode value,String lang){
        if(value.isObject()&&value.has("ro")&&value.has("en"))return value.path(lang);
        if(value.isArray()){
            ArrayNode array=mapper.createArrayNode();value.forEach(v->array.add(localize(v,lang)));return array;
        }
        if(value.isObject()){
            ObjectNode node=mapper.createObjectNode();value.fields().forEachRemaining(f->node.set(f.getKey(),localize(f.getValue(),lang)));return node;
        }
        return value;
    }
    /** Separate game evaluation after a submitted attempt; never called by the chat model. */
    public ObjectNode evaluate(String kind,String id,String optionId){
        JsonNode row=item(kind,id);
        boolean known="phishing".equals(kind)?Set.of("safe","suspicious").contains(Objects.toString(optionId,"")):
                java.util.stream.StreamSupport.stream(row.path("options").spliterator(),false).anyMatch(o->o.path("id").asText().equals(optionId));
        if(!known)throw ApiException.badRequest("INVALID_OPTION","Alege una dintre opțiunile afișate.","Choose one of the displayed options.");
        String answer=row.path("phishing".equals(kind)?"answer":"correctOptionId").asText();
        ObjectNode feedback=mapper.createObjectNode();
        feedback.put("correct",answer.equals(optionId));
        feedback.put("answer",answer);
        for(String key:List.of("explanation","clues","indicators","recommendation"))if(row.has(key))feedback.set(key,row.get(key));
        return feedback;
    }
}
