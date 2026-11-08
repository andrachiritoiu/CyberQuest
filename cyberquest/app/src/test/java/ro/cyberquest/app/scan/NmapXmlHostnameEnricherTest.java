package ro.cyberquest.app.scan;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class NmapXmlHostnameEnricherTest {
    private final NmapXmlHostnameEnricher enricher = new NmapXmlHostnameEnricher(new ObjectMapper());

    private static final String XML = """
            <?xml version="1.0"?>
            <!DOCTYPE nmaprun>
            <nmaprun>
              <host><status state="up"/><address addr="192.168.1.10" addrtype="ipv4"/><ports/></host>
              <host><status state="up"/><address addr="192.168.1.11" addrtype="ipv4"/>
                <hostnames><hostname name="existing.lan"/></hostnames><ports/></host>
              <host><status state="up"/><address addr="192.168.1.12" addrtype="ipv4"/><ports/></host>
            </nmaprun>
            """;

    private byte[] xml() {
        return XML.getBytes(StandardCharsets.UTF_8);
    }

    @Test void addsHintOnlyToMatchingHostWithoutName() {
        String out = new String(enricher.apply(xml(),
                Map.of("192.168.1.10", "printer.lan", "192.168.1.99", "ghost.lan")), StandardCharsets.UTF_8);
        assertTrue(out.contains("name=\"printer.lan\""));
        assertFalse(out.contains("ghost.lan"));
    }

    @Test void neverOverwritesAnExistingNmapHostname() {
        String out = new String(enricher.apply(xml(),
                Map.of("192.168.1.11", "resolver.lan")), StandardCharsets.UTF_8);
        assertTrue(out.contains("existing.lan"));
        assertFalse(out.contains("resolver.lan"));
    }

    @Test void parsesOnlyPrivateIpsAndValidHostnames() {
        Map<String, String> hints = enricher.parseHints("""
                {"192.168.1.10":"printer.lan","8.8.8.8":"public.lan",
                 "192.168.1.11":"<b>x</b>","192.168.1.12":"bad name","192.168.1.13":"ok.lan."}
                """);
        assertEquals(Map.of("192.168.1.10", "printer.lan", "192.168.1.13", "ok.lan"), hints);
    }

    @Test void invalidJsonAndBrokenXmlAreHandledSafely() {
        assertTrue(enricher.parseHints("{not json").isEmpty());
        assertTrue(enricher.parseHints(null).isEmpty());
        assertTrue(enricher.parseHints("{\"8.8.8.8\":\"public.lan\"}").isEmpty());

        byte[] original = "<not-nmaprun/>".getBytes(StandardCharsets.UTF_8);
        assertArrayEquals(original, enricher.apply(original, Map.of("192.168.1.10", "x.lan")));

        byte[] broken = "<nmaprun><host>".getBytes(StandardCharsets.UTF_8);
        assertArrayEquals(broken, enricher.apply(broken, Map.of("192.168.1.10", "x.lan")));
    }

    @Test void missingHostnameStaysNullWhenNoHintExists() {
        byte[] plain = ("<nmaprun><host><status state=\"up\"/>"
                + "<address addr=\"192.168.1.10\" addrtype=\"ipv4\"/><ports/></host></nmaprun>")
                .getBytes(StandardCharsets.UTF_8);
        String out = new String(enricher.apply(plain, Map.of()), StandardCharsets.UTF_8);
        assertFalse(out.contains("<hostname"));
    }
}
