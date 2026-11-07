package ro.cyberquest.app.security;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import ro.cyberquest.app.history.ScanRepository;

import java.nio.charset.StandardCharsets;
import java.util.stream.Stream;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * A8 security battery for gaps not already covered by:
 * LocalhostGuardFilterTest, MockApiTest, ImportApiTest, ScopeGuardTest,
 * NmapXmlParserTest, B7RobustnessTest, and ProcessNmapRunnerTest.
 */
@SpringBootTest
@AutoConfigureMockMvc
class A8SecurityBatteryTest {

    private static final String LOCAL_HOST = "127.0.0.1:8080";
    private static final String HTML_TITLE =
            "<script>alert(1)</script><img src=x onerror=alert(2)>";
    private static final String HTML_BANNER_XML = """
            <?xml version="1.0" encoding="UTF-8"?>
            <!DOCTYPE nmaprun>
            <nmaprun scanner="nmap" args="test" start="1" version="7.98" xmloutputversion="1.05">
              <host>
                <status state="up" reason="user-set"/>
                <address addr="192.168.1.5" addrtype="ipv4"/>
                <ports>
                  <port protocol="tcp" portid="80">
                    <state state="open" reason="syn-ack"/>
                    <service name="http" product="nginx" version="1.31.8"/>
                    <script id="http-title" output="&lt;script&gt;alert(1)&lt;/script&gt;&lt;img src=x onerror=alert(2)&gt;"/>
                  </port>
                </ports>
              </host>
            </nmaprun>
            """;

    @Autowired
    MockMvc mvc;

    @Autowired
    ScanRepository scans;

    @BeforeEach
    void clean() {
        scans.deleteAll();
    }

    private static MockHttpServletRequestBuilder withConfirm(MockHttpServletRequestBuilder builder) {
        return builder.header("Host", LOCAL_HOST).header("X-CyberQuest-Confirm", "1");
    }

    private ResultActions liveScan(String target, boolean confirm) throws Exception {
        return mvc.perform(withConfirm(post("/api/scans/live"))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"target\":\"" + target + "\",\"confirm\":" + confirm + "}"));
    }

    static Stream<Arguments> deniedTargets() {
        return Stream.of(
                Arguments.of("8.8.8.8", HttpStatus.FORBIDDEN, "PUBLIC_IP"),
                Arguments.of("127.0.0.1", HttpStatus.FORBIDDEN, "RESERVED_IP"),
                Arguments.of("192.168.50.0/24", HttpStatus.FORBIDDEN, "OUT_OF_SCOPE"),
                Arguments.of("192.168.0.0/16", HttpStatus.BAD_REQUEST, "TOO_LARGE"),
                Arguments.of("not-an-ip", HttpStatus.BAD_REQUEST, "INVALID_TARGET")
        );
    }

    @ParameterizedTest(name = "{0} -> {2}")
    @MethodSource("deniedTargets")
    void deniedLiveScanDoesNotCreateScan(String target, HttpStatus status, String code) throws Exception {
        liveScan(target, true)
                .andExpect(status().is(status.value()))
                .andExpect(jsonPath("$.error_code").value(code));
        assertEquals(0, scans.list().size(), "A denied scan must not create a history row");
    }

    @Test
    void liveScanWithoutConfirmHeaderIsForbiddenAndCreatesNoScan() throws Exception {
        mvc.perform(post("/api/scans/live")
                        .header("Host", LOCAL_HOST)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"target\":\"192.168.1.5\",\"confirm\":true}"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error_code").value("CONFIRM_HEADER_REQUIRED"));
        assertEquals(0, scans.list().size());
    }

    @Test
    void htmlInBannerTitleIsReturnedAsJsonTextNotHtml() throws Exception {
        MockMultipartFile file = new MockMultipartFile(
                "file", "banner-html.xml", "text/xml",
                HTML_BANNER_XML.getBytes(StandardCharsets.UTF_8));

        String body = mvc.perform(withConfirm(multipart("/api/scans/import").file(file)))
                .andExpect(status().isCreated())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.devices[0].ports[0].title").value(HTML_TITLE))
                .andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);

        assertFalse(body.stripLeading().startsWith("<html"),
                "The API must not return an HTML document for a banner title");
        assertEquals(1, scans.list().size());
    }
}
