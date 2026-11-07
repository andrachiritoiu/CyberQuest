package ro.cyberquest.app.api;

import com.cyberquest.engine.Device;
import com.cyberquest.engine.Finding;
import com.cyberquest.engine.analysis.RiskPrioritizer;
import com.cyberquest.engine.batch.BatchAnalyzer;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.core.io.ClassPathResource;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import ro.cyberquest.app.history.ScanRepository;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Importul din aplicatie si CLI-ul lui B (care scrie CSV-urile oficiale) trebuie sa dea acelasi rezultat. */
@SpringBootTest
@AutoConfigureMockMvc
class EngineConsistencyTest {

    @Autowired
    MockMvc mvc;

    @Autowired
    ScanRepository scans;

    @Autowired
    ObjectMapper mapper;

    @TempDir
    Path tmp;

    @BeforeEach
    void clean() {
        scans.deleteAll();
    }

    private JsonNode importLab() throws Exception {
        byte[] xml = new ClassPathResource("xml/lab-small.xml").getContentAsByteArray();
        String body = mvc.perform(multipart("/api/scans/import")
                        .file(new MockMultipartFile("file", "lab-small.xml", "text/xml", xml))
                        .header("X-CyberQuest-Confirm", "1"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);
        return mapper.readTree(body);
    }

    @Test
    void importHasOfficialFindingsAndScore() throws Exception {
        byte[] xml = new ClassPathResource("xml/lab-small.xml").getContentAsByteArray();
        mvc.perform(multipart("/api/scans/import")
                        .file(new MockMultipartFile("file", "lab-small.xml", "text/xml", xml))
                        .header("X-CyberQuest-Confirm", "1"))
                .andExpect(status().isCreated())
                // 100 - (TELNET 20 + HTTP_ADMIN 10 + SMB 10 + SSH 0) = 60; UPnP open|filtered nu conteaza
                .andExpect(jsonPath("$.network_score").value(60))
                .andExpect(jsonPath("$.findings.length()").value(4))
                .andExpect(jsonPath("$.findings[0].code").value("SSH_OPEN"))
                .andExpect(jsonPath("$.findings[0].severity").value("info"))
                .andExpect(jsonPath("$.findings[1].code").value("TELNET_OPEN"))
                .andExpect(jsonPath("$.findings[1].severity").value("high"))
                .andExpect(jsonPath("$.findings[1].points").value(20))
                .andExpect(jsonPath("$.findings[1].evidence_id").isNotEmpty())
                .andExpect(jsonPath("$.findings[2].code").value("HTTP_ADMIN_CLEARTEXT"))
                .andExpect(jsonPath("$.findings[3].code").value("SMB_EXPOSED"))
                .andExpect(jsonPath("$.findings[3].ip").value("192.168.1.30"))
                .andExpect(jsonPath("$.most_dangerous.ip").value("192.168.1.1"))
                .andExpect(jsonPath("$.most_dangerous.code").value("TELNET_OPEN"))
                .andExpect(jsonPath("$.first_fix_code").value("TELNET_OPEN"))
                .andExpect(jsonPath("$.devices[0].ports[2].title").value("Admin Login"))
                .andExpect(jsonPath("$.devices[0].ports[2].product").value("nginx"))
                .andExpect(jsonPath("$.devices[0].ports[0].version").value("8.9"))
                // B6: hostname-ul contine tokenul "router"; .30 nu are hostname -> "unknown"
                .andExpect(jsonPath("$.devices[0].type").value("router"))
                .andExpect(jsonPath("$.devices[1].type").value("unknown"));
    }

    @Test
    void importMatchesBatchCliOnTheSameFile() throws Exception {
        JsonNode imported = importLab();

        Path input = Files.createDirectory(tmp.resolve("in"));
        Files.write(input.resolve("lab-small.xml"), new ClassPathResource("xml/lab-small.xml").getContentAsByteArray());
        BatchAnalyzer.Result batch = new BatchAnalyzer().analyze(input).get(0);

        assertEquals(batch.networkScore().intValue(), imported.get("network_score").asInt());

        List<String> expected = new ArrayList<>();
        for (Device d : batch.devices()) {
            for (Finding f : d.findings()) {
                expected.add(d.ip() + "|" + f.port() + "|" + f.protocol() + "|" + f.code() + "|" + f.severity()
                        + "|" + f.points() + "|" + f.evidenceId());
            }
        }
        List<String> actual = new ArrayList<>();
        for (JsonNode f : imported.get("findings")) {
            actual.add(f.get("ip").asText() + "|" + (f.get("port").isNull() ? "null" : f.get("port").asText())
                    + "|" + (f.get("protocol").isNull() ? "null" : f.get("protocol").asText())
                    + "|" + f.get("code").asText() + "|" + f.get("severity").asText()
                    + "|" + f.get("points").asInt() + "|" + f.get("evidence_id").asText());
        }
        expected.sort(null);
        actual.sort(null);
        assertEquals(expected, actual);

        // Cel mai periculos dispozitiv si primul pas vin din B6 (RiskPrioritizer), nu din aplicatie.
        var top = new RiskPrioritizer().select(batch.devices()).orElseThrow();
        assertEquals(top.ip(), imported.get("most_dangerous").get("ip").asText());
        assertEquals(top.firstFixCode(), imported.get("most_dangerous").get("code").asText());
        assertEquals(top.firstFixCode(), imported.get("first_fix_code").asText());
    }
}
