package ro.cyberquest.agent;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.net.URI;
import java.net.http.*;
import java.security.SecureRandom;
import java.time.*;
import java.util.*;

public class AgentPairingClient {
    private final URI base;
    private final HttpClient http=HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();
    private final ObjectMapper mapper=new ObjectMapper();

    public record RemoteScan(String requestId, String status, String target, Boolean confirm) { }
    public record HeartbeatState(String status, RemoteScan scan) { }

    public AgentPairingClient(String backend){
        URI uri=URI.create(backend);
        if(!"http".equals(uri.getScheme()) || uri.getHost()==null || !Set.of("localhost","127.0.0.1").contains(uri.getHost())
                || uri.getUserInfo()!=null || uri.getQuery()!=null || uri.getFragment()!=null
                || !(uri.getPath().isEmpty() || "/".equals(uri.getPath())))
            throw new IllegalArgumentException("Backend must be an HTTP loopback origin.");
        base=uri;
    }

    private JsonNode post(String path,Map<String,?> body,String header,String secret) throws Exception {
        var builder=HttpRequest.newBuilder(base.resolve(path)).timeout(Duration.ofSeconds(10))
                .header("Content-Type","application/json").header("X-CyberQuest-Confirm","1")
                .POST(HttpRequest.BodyPublishers.ofByteArray(mapper.writeValueAsBytes(body)));
        if(header!=null)builder.header(header,secret);
        var result=http.send(builder.build(),HttpResponse.BodyHandlers.ofString());
        if(result.statusCode()!=200){
            // Do not print request/response bodies, codes or credentials.
            throw new IllegalStateException("Agent request failed (HTTP "+result.statusCode()+"). The pairing may be invalid, expired, or revoked.");
        }
        return mapper.readTree(result.body());
    }

    public AgentCredentialStore.Credential pair(String code,String name,AgentCredentialStore store,Duration timeout) throws Exception {
        if(code==null || !code.matches("[0-9]{3}-?[0-9]{3}"))throw new IllegalArgumentException("Enter six digits, optionally formatted XXX-XXX.");
        byte[] bytes=new byte[32];new SecureRandom().nextBytes(bytes);
        String ticket=Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        var claim=post("/api/local-agent/pairing/claim",Map.of("code",code,"agent_name",name,"ticket",ticket),null,null);
        String id=claim.path("claim_id").asText();
        long deadline=System.nanoTime()+timeout.toNanos();
        do {
            var reply=post("/api/local-agent/pairing/poll",Map.of("claim_id",id),"X-Agent-Claim",ticket);
            if("CONFIRMED".equals(reply.path("status").asText())){
                var credential=new AgentCredentialStore.Credential(reply.path("agent_id").asText(),
                        reply.path("credential").asText(),base.toString());
                if(credential.credential().length()<32)throw new IllegalStateException("Invalid credential response.");
                store.save(credential); // Persist privately BEFORE acknowledging delivery.
                heartbeat(credential);
                return credential;
            }
            if(!"CLAIMED".equals(reply.path("status").asText()))throw new IllegalStateException("Pairing expired or was cancelled.");
            Thread.sleep(2000);
        }while(System.nanoTime()<deadline);
        throw new IllegalStateException("Timed out waiting for browser confirmation.");
    }

    public void heartbeat(AgentCredentialStore.Credential credential) throws Exception {
        heartbeat(credential, null, null);
    }

    /** Sends detected network/previous result and returns the optional pending scan job. */
    public HeartbeatState heartbeat(AgentCredentialStore.Credential credential, AgentNetwork.Info network,
                                    AgentScanService.Outcome result) throws Exception {
        Map<String,Object> body = new LinkedHashMap<>();
        if (network != null) {
            Map<String,Object> n = new LinkedHashMap<>();
            put(n, "interface_name", network.interfaceName());
            put(n, "local_ip", network.localIp());
            put(n, "subnet", network.subnet());
            put(n, "gateway", network.gateway());
            put(n, "ssid", network.ssid());
            body.put("network", n);
        }
        if (result != null) {
            Map<String,Object> r = new LinkedHashMap<>();
            put(r, "request_id", result.requestId());
            put(r, "status", result.status());
            put(r, "scan_id", result.scanId());
            put(r, "error", result.error());
            body.put("result", r);
        }
        JsonNode root = post("/api/local-agent/heartbeat", body, "X-Agent-Credential", credential.credential());
        JsonNode scan = root.path("scan");
        RemoteScan job = null;
        String requestId = scan.path("request_id").asText("");
        if (scan.isObject() && !requestId.isBlank()) {
            job = new RemoteScan(requestId, scan.path("status").asText(""),
                    scan.path("target").isNull() ? null : scan.path("target").asText(),
                    scan.path("confirm").asBoolean(false));
        }
        return new HeartbeatState(root.path("status").asText(""), job);
    }

    private static void put(Map<String,Object> map, String key, Object value) {
        if (value != null) map.put(key, value);
    }

    public static void main(String[] args) throws Exception {
        String backend=System.getenv().getOrDefault("CYBERQUEST_BACKEND_URL","http://127.0.0.1:8080");
        String name="CyberQuest Local Agent";
        for(String arg:args){
            if(arg.startsWith("--backend="))backend=arg.substring(10);
            else if(arg.startsWith("--name="))name=arg.substring(7);
            else throw new IllegalArgumentException("Options: --backend=http://127.0.0.1:8080 --name=MyAgent");
        }
        var client=new AgentPairingClient(backend);
        System.out.println("CyberQuest Local Agent\nEnter pairing code:");
        var console=System.console();
        // Hidden input avoids recording a pairing code in terminal output.
        String code=console==null?new java.io.BufferedReader(new java.io.InputStreamReader(System.in)).readLine()
                :new String(console.readPassword());
        System.out.println("Connecting to local CyberQuest...\nWaiting for confirmation in browser...");
        var credential=client.pair(code,name,AgentCredentialStore.configured(),Duration.ofMinutes(5));
        System.out.println("Agent connected successfully! Keep this window open; scans requested in the browser run here.");
        runLoop(credential, client);
    }

    public static void resume() throws Exception {
        var credential=AgentCredentialStore.configured().load();
        if(credential==null)throw new IllegalStateException("No paired credential. Run pair first.");
        var client=new AgentPairingClient(credential.backendUrl());
        System.out.println("Resuming paired agent. Keep this window open; Ctrl+C stops heartbeats and scans.");
        runLoop(credential, client);
    }

    private static void runLoop(AgentCredentialStore.Credential credential, AgentPairingClient client) {
        ProcessRunner runner = new SystemProcessRunner();
        new HeartbeatLoop(credential, client, AgentRuntime.network(runner), AgentRuntime.scanService(runner)).run();
    }
}
