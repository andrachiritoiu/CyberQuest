package ro.cyberquest.agent;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class AgentHostnamesTest {
    private record Harness(AgentHostnames resolver, List<String> commands) { }

    private Harness harness() {
        List<String> commands = Collections.synchronizedList(new ArrayList<>());
        ProcessRunner runner = (command, timeout) -> {
            String joined = String.join(" ", command);
            commands.add(joined);
            if (joined.equals("hostname")) return new ProcessRunner.Result(0, false, "agent-host\n");
            if (joined.startsWith("getent hosts 192.168.1.10")) {
                return new ProcessRunner.Result(0, false, "192.168.1.10  printer.lan  printer\n");
            }
            return new ProcessRunner.Result(2, false, "");
        };
        return new Harness(new AgentHostnames(runner), commands);
    }

    @Test void resolvesOnlyPrivateDiscoveredIpsAndUsesScannerNameOnce() {
        Harness h = harness();
        Map<String, String> names = h.resolver().resolve(
                List.of("192.168.1.10", "192.168.1.42", "8.8.8.8", "1.1.1.1", "169.254.1.1"),
                "192.168.1.42");
        assertEquals("printer.lan", names.get("192.168.1.10"));
        assertEquals("agent-host", names.get("192.168.1.42"));
        assertEquals(2, names.size());
        assertTrue(h.commands().stream().noneMatch(c -> c.contains("8.8.8.8")));
        assertTrue(h.commands().stream().noneMatch(c -> c.contains("1.1.1.1")));
        assertTrue(h.commands().stream().noneMatch(c -> c.contains("169.254.1.1")));
        assertTrue(h.commands().stream().noneMatch(c -> c.contains("getent hosts 192.168.1.42")));
    }

    @Test void scannerHostnameIsNeverAppliedToAnotherIp() {
        Harness h = harness();
        Map<String, String> names = h.resolver().resolve(List.of("192.168.1.10"), "192.168.1.42");
        assertEquals("printer.lan", names.get("192.168.1.10"));
        assertNull(names.get("192.168.1.42"));
    }

    @Test void rejectsMalformedIpHtmlAndIpLiteralNames() {
        assertEquals("ok.lan", AgentHostnames.clean("ok.lan."));
        assertNull(AgentHostnames.clean("<script>"));
        assertNull(AgentHostnames.clean("bad name"));
        assertNull(AgentHostnames.clean("192.168.1.10"));
        assertNull(AgentHostnames.clean("-leading"));
        assertNull(AgentHostnames.clean("a".repeat(254)));
    }

    @Test void privateDetectionIsRfc1918Only() {
        assertTrue(AgentHostnames.isPrivateIpv4("10.1.2.3"));
        assertTrue(AgentHostnames.isPrivateIpv4("172.16.0.1"));
        assertTrue(AgentHostnames.isPrivateIpv4("172.31.255.255"));
        assertTrue(AgentHostnames.isPrivateIpv4("192.168.1.1"));
        assertFalse(AgentHostnames.isPrivateIpv4("172.32.0.1"));
        assertFalse(AgentHostnames.isPrivateIpv4("8.8.8.8"));
        assertFalse(AgentHostnames.isPrivateIpv4("127.0.0.1"));
        assertFalse(AgentHostnames.isPrivateIpv4("::1"));
    }

    @Test void lookupFailureIsJustANullHint() {
        AgentHostnames resolver = new AgentHostnames((command, timeout) ->
                new ProcessRunner.Result(null, true, ""));
        assertTrue(resolver.resolve(List.of("192.168.1.10"), "192.168.1.42").isEmpty());
    }
}
