package ro.cyberquest.app.pairing;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.time.*;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicLong;
import java.util.zip.*;
import org.junit.jupiter.api.*;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import ro.cyberquest.app.api.ApiException;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(webEnvironment=SpringBootTest.WebEnvironment.RANDOM_PORT)
@AutoConfigureMockMvc
class LocalPairingTest {
    @TempDir static Path temporary;
    @DynamicPropertySource static void properties(DynamicPropertyRegistry registry){
        registry.add("cyberquest.pairing.key-file",()->temporary.resolve("pairing.key").toString());
    }
    @Autowired LocalPairingService service;
    @Autowired PairingSecrets secrets;
    @Autowired JdbcTemplate db;
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper mapper;
    @LocalServerPort int port;
    @BeforeEach void reset(){
        db.update("DELETE FROM local_agent_pairing");
        db.update("DELETE FROM local_agent_rate");
        db.update("DELETE FROM local_agent_scan");
    }
    String ticket(){return secrets.token();}

    @Test void generationUsesSixDigitsFiveMinutesAndNoPlaintextInDatabase() throws Exception {
        var code=service.generate();
        assertTrue(code.code().matches("[0-9]{3}-[0-9]{3}"));
        assertTrue(Duration.between(Instant.now(),Instant.parse(code.expiresAt())).toSeconds()<=300);
        String hash=db.queryForObject("SELECT code_hash FROM local_agent_pairing",String.class);
        assertNotEquals(code.code().replace("-",""),hash);
        assertEquals(secrets.hash(code.code().replace("-","")),hash);
        assertFalse(code.toString().contains(code.code()));
        var restarted=new PairingSecrets(temporary.resolve("pairing.key").toString());
        assertEquals(hash,restarted.hash(code.code().replace("-","")));
    }

    @Test void invalidConsumedAndExpiredCodes() {
        assertThrows(ApiException.class,()->service.claim("123456","Agent",ticket()));
        String usedCode=service.generate().code();
        service.claim(usedCode,"Agent",ticket());
        assertThrows(ApiException.class,()->service.claim(usedCode,"Agent",ticket()));
        reset();
        var code=service.generate();
        var millis=new AtomicLong(Instant.now().toEpochMilli()+301_000);
        Clock future=new Clock(){
            public ZoneId getZone(){return ZoneOffset.UTC;}
            public Clock withZone(ZoneId z){return this;}
            public Instant instant(){return Instant.ofEpochMilli(millis.get());}
        };
        var afterExpiry=new LocalPairingService(db,secrets,future);
        String expired=code.code();
        assertThrows(ApiException.class,()->afterExpiry.claim(expired,"Agent",ticket()));
        assertEquals("EXPIRED",afterExpiry.status().status());
    }

    @Test void rateLimitsClaimsAndGeneration() {
        for(int i=0;i<5;i++)assertThrows(ApiException.class,()->service.claim("invalid","Agent",ticket()));
        assertEquals(429,assertThrows(ApiException.class,()->service.claim("invalid","Agent",ticket())).status().value());
        for(int i=0;i<5;i++)service.generate();
        assertEquals(429,assertThrows(ApiException.class,()->service.generate()).status().value());
    }

    @Test void confirmationIssuesCredentialOnlyToClaimantAndRevocationWorks() throws Exception {
        var code=service.generate();
        String ticket=ticket();
        var claim=service.claim(code.code(),"Demo Agent",ticket);
        assertEquals("CLAIMED",service.status().status());
        assertNull(service.poll(claim.claimId(),ticket).credential());
        assertThrows(ApiException.class,()->service.poll(claim.claimId(),ticket()));
        var confirmation=mvc.perform(post("/api/local-agent/pairing/confirm")
                .header("X-CyberQuest-Confirm","1").contentType("application/json")
                .content(mapper.writeValueAsBytes(Map.of("claim_id",claim.claimId()))))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        assertFalse(confirmation.contains("credential"));
        var delivery=service.poll(claim.claimId(),ticket);
        assertNotNull(delivery.credential());
        assertFalse(service.status().toString().contains(delivery.credential()));
        String cipher=db.queryForObject("SELECT credential_cipher FROM local_agent_pairing",String.class);
        assertNotEquals(delivery.credential(),cipher);
        assertEquals(delivery.credential(),secrets.decrypt(cipher));
        service.heartbeat(delivery.credential());
        assertEquals("CONNECTED",service.status().status());
        assertNull(db.queryForObject("SELECT credential_cipher FROM local_agent_pairing",String.class));
        assertThrows(ApiException.class,()->service.poll(claim.claimId(),ticket));
        assertThrows(ApiException.class,()->service.confirm(claim.claimId()));
        service.disconnect();
        assertThrows(ApiException.class,()->service.heartbeat(delivery.credential()));
    }

    @Test void oldBrowserConfirmationCannotConfirmNewClaim() {
        var first=service.claim(service.generate().code(),"Old",ticket());
        var second=service.claim(service.generate().code(),"New",ticket());
        assertThrows(ApiException.class,()->service.confirm(first.claimId()));
        assertEquals("CLAIMED",service.status().status());
        service.confirm(second.claimId());
    }

    @Test void concurrentClaimsOnlyOneWins() throws Exception {
        String code=service.generate().code();
        var start=new CountDownLatch(1);
        try(var executor=Executors.newVirtualThreadPerTaskExecutor()){
            Callable<Boolean> claim=()->{start.await();try{service.claim(code,"Agent",ticket());return true;}catch(ApiException e){return false;}};
            var a=executor.submit(claim);var b=executor.submit(claim);start.countDown();
            assertNotEquals(a.get(5,TimeUnit.SECONDS),b.get(5,TimeUnit.SECONDS));
        }
    }

    @Test void heartbeatDeterminesConnectedAndDisconnected() {
        String ticket=ticket();
        var claim=service.claim(service.generate().code(),"Agent",ticket);
        service.confirm(claim.claimId());
        String credential=service.poll(claim.claimId(),ticket).credential();
        assertEquals("CONFIRMED",service.status().status());
        service.heartbeat(credential);
        var future=new LocalPairingService(db,secrets,Clock.offset(Clock.systemUTC(),Duration.ofSeconds(20)));
        assertEquals("DISCONNECTED",future.status().status());
        service.heartbeat(credential);
        assertEquals("CONNECTED",service.status().status());
    }

    @Test void httpGuardRejectsRemoteOriginAndMissingConfirmation() throws Exception {
        mvc.perform(post("/api/local-agent/pairing").contentType("application/json").content("{}")).andExpect(status().isForbidden());
        mvc.perform(post("/api/local-agent/pairing").header("X-CyberQuest-Confirm","1")
                .header("Origin","https://untrusted.invalid")).andExpect(status().isForbidden());
        mvc.perform(get("/api/local-agent/status").with(r->{r.setRemoteAddr("192.0.2.1");return r;}))
                .andExpect(status().isForbidden());
        mvc.perform(post("/api/local-agent/pairing").header("X-CyberQuest-Confirm","1"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.code").isString());
    }

    @Test void downloadIsActualDistribution() throws Exception {
        byte[] bytes=mvc.perform(get("/api/local-agent/download")).andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith("application/zip")).andReturn().getResponse().getContentAsByteArray();
        Set<String> entries=new HashSet<>();
        byte[] jar=null;
        try(var zip=new ZipInputStream(new java.io.ByteArrayInputStream(bytes))){
            ZipEntry entry;while((entry=zip.getNextEntry())!=null){
                entries.add(entry.getName());
                if(entry.getName().equals("cyberquest-agent.jar"))jar=zip.readAllBytes();
            }
        }
        assertTrue(entries.containsAll(Set.of("cyberquest-agent.jar","start-agent.cmd","start-agent.sh","README.md")));
        assertNotNull(jar);
        boolean main=false,dependencies=false;
        try(var zip=new ZipInputStream(new java.io.ByteArrayInputStream(jar))){
            ZipEntry entry;while((entry=zip.getNextEntry())!=null){
                main|=entry.getName().equals("BOOT-INF/classes/ro/cyberquest/agent/AgentApplication.class");
                dependencies|=entry.getName().startsWith("BOOT-INF/lib/spring-boot-");
            }
        }
        assertTrue(main && dependencies,"Download must contain runnable code and runtime dependencies");
    }

    @Test void packagedCliPairsWithRealBackendAndCredentialSurvivesRestart() throws Exception {
        Path jar=Path.of("../agent/target/cyberquest-agent.jar").toAbsolutePath();
        assertTrue(Files.isRegularFile(jar),"Build the full reactor (agent before app).");
        Path credentialFile=temporary.resolve("cli-credential.json");
        var code=service.generate();
        Process cli=startCli(jar,"pair",credentialFile,"--backend=http://127.0.0.1:"+port,"--name=CLI-Test");
        try {
            cli.getOutputStream().write((code.code()+"\n").getBytes(StandardCharsets.UTF_8));
            cli.getOutputStream().flush();
            org.awaitility.Awaitility.await().atMost(Duration.ofSeconds(15)).until(()->"CLAIMED".equals(service.status().status()));
            service.confirm(service.status().claimId());
            org.awaitility.Awaitility.await().atMost(Duration.ofSeconds(15)).until(()->"CONNECTED".equals(service.status().status()));
            assertTrue(Files.isRegularFile(credentialFile));
            assertTrue(Files.readString(credentialFile).contains("credential"));
        } finally {cli.destroyForcibly();cli.waitFor(5,TimeUnit.SECONDS);}
        db.update("UPDATE local_agent_pairing SET last_seen=0");
        assertEquals("DISCONNECTED",service.status().status());
        Process resumed=startCli(jar,"resume",credentialFile);
        try{
            org.awaitility.Awaitility.await().atMost(Duration.ofSeconds(15)).until(()->"CONNECTED".equals(service.status().status()));
        }finally{resumed.destroyForcibly();resumed.waitFor(5,TimeUnit.SECONDS);}
    }

    @Test void scanRequestRequiresAPairedAgent() {
        assertEquals(409,assertThrows(ApiException.class,()->service.requestScan("192.168.1.0/24",true)).status().value());
    }

    @Test void scanRequestIsDeliveredOnHeartbeatAndResultIsRecorded() throws Exception {
        String ticket=ticket();
        var claim=service.claim(service.generate().code(),"Agent",ticket);
        service.confirm(claim.claimId());
        String credential=service.poll(claim.claimId(),ticket).credential();
        service.heartbeat(credential);
        assertEquals("CONNECTED",service.status().status());

        assertThrows(ApiException.class,()->service.requestScan("192.168.1.0/24",false));
        var requested=service.requestScan("192.168.1.0/24",true);
        assertEquals("PENDING",requested.status());
        assertTrue(requested.confirm());

        var delivered=service.heartbeat(credential,new LocalPairingService.Heartbeat(
                new LocalPairingService.NetworkView("wlp2s0","192.168.1.42","192.168.1.0/24","192.168.1.1","RSH-devspark"),null));
        assertEquals("RUNNING",delivered.scan().status());
        assertEquals(requested.requestId(),delivered.scan().requestId());
        assertEquals("192.168.1.0/24",delivered.scan().target());
        assertEquals("wlp2s0",delivered.network().interfaceName());

        // One scan at a time.
        assertEquals(409,assertThrows(ApiException.class,()->service.requestScan("192.168.1.0/24",true)).status().value());

        var done=service.heartbeat(credential,new LocalPairingService.Heartbeat(null,
                new LocalPairingService.ScanResult(requested.requestId(),"DONE",42L,null)));
        assertEquals("DONE",done.scan().status());
        assertEquals(Long.valueOf(42),done.scan().scanId());
        assertNull(done.scan().error());
    }

    @Test void agentImportEnrichesHostnamesMasksMacsAndRejectsPublicHints() throws Exception {
        String ticket=ticket();
        var claim=service.claim(service.generate().code(),"Agent",ticket);
        service.confirm(claim.claimId());
        String credential=service.poll(claim.claimId(),ticket).credential();
        service.heartbeat(credential);

        String xml = """
                <?xml version="1.0"?>
                <!DOCTYPE nmaprun>
                <nmaprun>
                  <host>
                    <status state="up"/>
                    <address addr="192.168.1.10" addrtype="ipv4"/>
                    <address addr="AA:BB:CC:DD:EE:FF" addrtype="mac" vendor="Synthetic"/>
                    <ports><port protocol="tcp" portid="80"><state state="open"/><service name="http"/></port></ports>
                  </host>
                </nmaprun>
                """;
        var tcp=new MockMultipartFile("tcp","tcp.xml","application/xml",xml.getBytes(StandardCharsets.UTF_8));
        var udp=new MockMultipartFile("udp","udp.xml","application/xml",xml.getBytes(StandardCharsets.UTF_8));
        var hints=new MockMultipartFile("hostnames","hostnames.json","application/json",
                "{\"192.168.1.10\":\"printer.lan\",\"192.168.1.99\":\"ghost.lan\",\"8.8.8.8\":\"public.lan\"}"
                        .getBytes(StandardCharsets.UTF_8));
        String response=mvc.perform(multipart("/api/local-agent/scans/import")
                        .file(tcp).file(udp).file(hints)
                        .header("X-Agent-Credential",credential)
                        .header("X-CyberQuest-Confirm","1"))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        long scanId=mapper.readTree(response).path("scan_id").asLong();
        assertTrue(scanId>0);

        String detail=mvc.perform(get("/api/scans/"+scanId)).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        JsonNode devices=mapper.readTree(detail).path("devices");
        boolean found=false;
        for(JsonNode device:devices){
            if("192.168.1.10".equals(device.path("ip").asText())){
                assertEquals("printer.lan",device.path("hostname").asText());
                assertEquals("AA:BB:CC:xx:xx:xx",device.path("mac_masked").asText());
                found=true;
            }
        }
        assertTrue(found);
        String raw=db.queryForObject("SELECT raw_xml FROM scans WHERE id=?",String.class,scanId);
        assertNotNull(raw);
        assertFalse(raw.contains("DD:EE:FF"));
        assertTrue(raw.contains("AA:BB:CC:xx:xx:xx"));
    }

    private Process startCli(Path jar,String command,Path credential,String...args) throws Exception {
        List<String> arguments=new ArrayList<>(List.of(Path.of(System.getProperty("java.home"),"bin","java").toString(),
                "-jar",jar.toString(),command));arguments.addAll(List.of(args));
        var builder=new ProcessBuilder(arguments).redirectErrorStream(true);
        builder.environment().put("CYBERQUEST_AGENT_CREDENTIAL_FILE",credential.toString());
        // Output is discarded so neither test failure logs nor terminals echo secret input.
        builder.redirectOutput(ProcessBuilder.Redirect.DISCARD);
        return builder.start();
    }
}
