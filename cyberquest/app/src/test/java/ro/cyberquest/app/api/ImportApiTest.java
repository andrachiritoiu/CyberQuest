package ro.cyberquest.app.api;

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
import org.springframework.test.web.servlet.ResultActions;
import ro.cyberquest.app.history.ScanRepository;

import java.io.IOException;
import java.nio.charset.StandardCharsets;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class ImportApiTest {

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

    private ResultActions upload(String uploadName, byte[] content) throws Exception {
        MockMultipartFile file = new MockMultipartFile("file", uploadName, "text/xml", content);
        return mvc.perform(multipart("/api/scans/import").file(file).header("X-CyberQuest-Confirm", "1"));
    }

    private static byte[] xml(String name) throws IOException {
        return new ClassPathResource("xml/" + name).getContentAsByteArray();
    }

    private long importLab() throws Exception {
        String body = upload("lab-small.xml", xml("lab-small.xml"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);
        return mapper.readTree(body).get("scan_id").asLong();
    }

    @Test
    void validImportIsSavedAndListed() throws Exception {
        upload("C:\\Users\\x\\lab-small.xml", xml("lab-small.xml"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.scan_id").isNumber())
                .andExpect(jsonPath("$.status").value("done"))
                .andExpect(jsonPath("$.error").doesNotExist())
                .andExpect(jsonPath("$.source").value("import"))
                .andExpect(jsonPath("$.file").value("lab-small.xml"))
                .andExpect(jsonPath("$.devices.length()").value(2))
                .andExpect(jsonPath("$.devices[0].ip").value("192.168.1.1"))
                .andExpect(jsonPath("$.devices[0].vendor").value("TP-Link"))
                .andExpect(jsonPath("$.devices[0].ports.length()").value(3))
                .andExpect(jsonPath("$.devices[0].ports[1].service").value("telnet"))
                .andExpect(jsonPath("$.devices[1].ports[1].protocol").value("udp"))
                .andExpect(jsonPath("$.devices[1].ports[1].state").value("open|filtered"));

        mvc.perform(get("/api/scans"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].file").value("lab-small.xml"))
                .andExpect(jsonPath("$[0].status").value("done"));
    }

    @Test
    void detailReadsBackWhatImportReturned() throws Exception {
        String imported = upload("lab-small.xml", xml("lab-small.xml"))
                .andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);
        JsonNode first = mapper.readTree(imported);
        String detail = mvc.perform(get("/api/scans/" + first.get("scan_id").asLong()))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);
        assertEquals(first, mapper.readTree(detail));
    }

    @Test
    void macsAreMaskedAndUntrustedTextIsKeptAsText() throws Exception {
        long id = importLab();
        String body = mvc.perform(get("/api/scans/" + id))
                .andExpect(jsonPath("$.devices[0].mac_masked").value("AA:BB:CC:xx:xx:xx"))
                .andExpect(jsonPath("$.devices[1].mac_masked").value("11:22:33:xx:xx:xx"))
                .andExpect(jsonPath("$.devices[0].hostname").value("<b>router</b>-sufragerie-ăîșț"))
                .andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);
        assertFalse(body.contains("DD:EE:FF"), "MAC-ul complet nu are voie sa apara");
        assertFalse(body.contains("44:55:66"), "MAC-ul complet nu are voie sa apara");
    }

    @Test
    void brokenFileIs422AndNextFileStillWorks() throws Exception {
        // Ca V7: mesaj clar, nimic salvat, iar fisierul urmator se proceseaza normal.
        upload("V7_broken.xml", xml("broken.xml"))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.error_code").value("PARSE_ERROR"))
                .andExpect(jsonPath("$.message_ro").isNotEmpty())
                .andExpect(jsonPath("$.message_en").isNotEmpty());
        assertEquals(0, scans.list().size());

        importLab();
        assertEquals(1, scans.list().size());
    }

    @Test
    void externalEntitiesAreRefused() throws Exception {
        upload("xxe.xml", xml("xxe.xml"))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.error_code").value("PARSE_ERROR"));
        assertEquals(0, scans.list().size());
    }

    @Test
    void wrongRootAndGarbageAreRefused() throws Exception {
        upload("page.xml", xml("wrong-root.xml"))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.error_code").value("PARSE_ERROR"));
        upload("x.xml", "this is not xml".getBytes(StandardCharsets.UTF_8))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.error_code").value("PARSE_ERROR"));
        upload("empty.xml", new byte[0])
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.error_code").value("PARSE_ERROR"));
    }

    @Test
    void errorMessageDoesNotLeakInternals() throws Exception {
        String body = upload("xxe.xml", xml("xxe.xml"))
                .andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);
        assertFalse(body.contains("Exception"), body);
        assertFalse(body.contains("win.ini"), body);
    }

    @Test
    void fileOver10MbIs413() throws Exception {
        byte[] big = new byte[10 * 1024 * 1024 + 1];
        upload("big.xml", big)
                .andExpect(status().isPayloadTooLarge())
                .andExpect(jsonPath("$.error_code").value("FILE_TOO_LARGE"));
    }

    @Test
    void unknownScanIs404() throws Exception {
        mvc.perform(get("/api/scans/424242"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error_code").value("NOT_FOUND"));
    }

    @Test
    void compareAndTraceNeedExistingScans() throws Exception {
        long a = importLab();
        long b = importLab();
        mvc.perform(get("/api/scans/" + a + "/compare/" + b))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.before_scan_id").value(a))
                .andExpect(jsonPath("$.after_scan_id").value(b));
        mvc.perform(get("/api/scans/" + a + "/compare/424242"))
                .andExpect(status().isNotFound());
        mvc.perform(get("/api/scans/" + a + "/trace"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.scan_id").value(a));
    }

    @Test
    void deleteHistoryRemovesImportedScans() throws Exception {
        importLab();
        mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .delete("/api/history").param("confirm", "true").header("X-CyberQuest-Confirm", "1"))
                .andExpect(status().isNoContent());
        assertEquals(0, scans.list().size());
    }
}
