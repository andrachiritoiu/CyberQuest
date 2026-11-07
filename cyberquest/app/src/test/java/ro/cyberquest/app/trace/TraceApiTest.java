package ro.cyberquest.app.trace;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.core.io.ClassPathResource;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import ro.cyberquest.app.history.ScanRepository;

import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** C7: cele 6 etape si fiecare finding legat de linia lui din XML. */
@SpringBootTest
@AutoConfigureMockMvc
class TraceApiTest {

    @Autowired
    MockMvc mvc;

    @Autowired
    ScanRepository scans;

    @Autowired
    ObjectMapper mapper;

    @BeforeEach
    void clean() {
        scans.deleteAll();
    }

    private long importXml(String name) throws Exception {
        byte[] xml = new ClassPathResource("xml/" + name).getContentAsByteArray();
        String body = mvc.perform(multipart("/api/scans/import")
                        .file(new MockMultipartFile("file", name, "text/xml", xml))
                        .header("X-CyberQuest-Confirm", "1"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);
        return mapper.readTree(body).get("scan_id").asLong();
    }

    private JsonNode trace(long id) throws Exception {
        return mapper.readTree(mvc.perform(get("/api/scans/" + id + "/trace")).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8));
    }

    @Test
    void sixStepsInOrder() throws Exception {
        long id = importXml("lab-small.xml");
        JsonNode t = trace(id);
        List<String> steps = new ArrayList<>();
        t.get("steps").forEach(s -> steps.add(s.get("step").asText()));
        assertEquals(TraceService.STEPS, steps);

        JsonNode s = t.get("steps");
        assertEquals("import", s.get(0).get("detail").get("source").asText());
        assertEquals(2, s.get(1).get("detail").get("hosts").asInt());
        assertEquals(4, s.get(1).get("detail").get("open_ports").asInt()); // 22, 23, 80, 445; udp 1900 e open|filtered
        assertEquals(4, s.get(2).get("detail").get("findings").asInt());
        assertEquals(4, s.get(2).get("detail").get("located_in_xml").asInt());
        assertEquals(40, s.get(3).get("detail").get("points").asInt());
        assertEquals(60, s.get(3).get("detail").get("network_score").asInt());
        assertTrue(s.get(4).get("detail").get("previous_scan_id").isNull());
        assertEquals("TELNET_OPEN", s.get(5).get("detail").get("first_fix_code").asText());

        // timpii sunt in ordine
        for (int i = 1; i < s.size(); i++) {
            assertTrue(s.get(i - 1).get("ts").asText().compareTo(s.get(i).get("ts").asText()) <= 0);
        }
    }

    @Test
    void everyFindingPointsToItsXmlLine() throws Exception {
        long id = importXml("lab-small.xml");
        String[] xml = new String(new ClassPathResource("xml/lab-small.xml").getContentAsByteArray(),
                StandardCharsets.UTF_8).split("\\R", -1);
        JsonNode findings = trace(id).get("findings");
        assertEquals(4, findings.size());
        for (JsonNode f : findings) {
            int line = f.get("evidence_line").asInt();
            String expectedLine = xml[line - 1];
            assertTrue(expectedLine.contains("portid=\"" + f.get("port").asInt() + "\""), f.toString());
            assertEquals(expectedLine.strip(), f.get("xml_excerpt").asText());
            assertTrue(f.get("evidence_id").asText().startsWith(f.get("code").asText()));
        }
        // aceeasi linie apare si in detaliul scanarii
        JsonNode scan = mapper.readTree(mvc.perform(get("/api/scans/" + id))
                .andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8));
        assertEquals(findings.get(1).get("evidence_line").asInt(), scan.get("findings").get(1).get("evidence_line").asInt());
    }

    @Test
    void secondImportComparesWithFirst() throws Exception {
        long before = importXml("lab-small.xml");
        long after = importXml("lab-small-after.xml");
        JsonNode history = trace(after).get("steps").get(4).get("detail");
        assertEquals(before, history.get("previous_scan_id").asLong());
        assertEquals(2, history.get("findings_resolved").asInt());
        assertEquals(5, history.get("score_delta").asInt());
    }

    @Test
    void unknownScanIs404() throws Exception {
        mvc.perform(get("/api/scans/424242/trace")).andExpect(status().isNotFound());
    }

    @Test
    void locatorHandlesHostsPortsAndDeviceLevel() {
        String xml = String.join("\n",
                "<nmaprun>",
                "<host>",
                "<address addr=\"10.0.0.1\" addrtype=\"ipv4\"/>",
                "<ports>",
                "<port protocol=\"udp\" portid=\"53\"><state state=\"open\"/></port>",
                "<port protocol=\"tcp\" portid=\"53\"><state state=\"open\"/></port>",
                "</ports>",
                "</host>",
                "<host>",
                "<address addr=\"10.0.0.10\" addrtype=\"ipv4\"/>",
                "<ports><port protocol=\"tcp\" portid=\"23\"><state state=\"open\"/></port></ports>",
                "</host>",
                "</nmaprun>");
        EvidenceLocator l = new EvidenceLocator(xml);
        assertEquals(5, l.line("10.0.0.1", 53, "udp"));
        assertEquals(6, l.line("10.0.0.1", 53, "tcp"));
        assertEquals(11, l.line("10.0.0.10", 23, "tcp"));
        assertNull(l.line("10.0.0.1", 23, "tcp"), "portul 23 e al altui host");
        assertEquals(10, l.line("10.0.0.10", null, null)); // finding la nivel de dispozitiv -> linia adresei
        assertNull(l.line("10.0.0.99", null, null));
        assertNull(new EvidenceLocator(null).line("10.0.0.1", 53, "tcp"));
    }
}
