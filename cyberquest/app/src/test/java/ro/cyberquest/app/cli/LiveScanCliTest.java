package ro.cyberquest.app.cli;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import ro.cyberquest.app.net.NetworkInfo;
import ro.cyberquest.app.net.TeamHotspot;
import ro.cyberquest.app.scan.NmapRunner;
import ro.cyberquest.app.scan.NmapScanException;
import ro.cyberquest.app.scan.NmapScanResult;
import ro.cyberquest.engine.guard.GuardDecision;
import ro.cyberquest.engine.guard.NetworkContext;
import ro.cyberquest.engine.guard.ScopeGuard;

import java.io.ByteArrayOutputStream;
import java.io.PrintStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicInteger;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

/** CLI-ul live (FR-15) cu retea si nmap simulate: niciun test nu porneste un proces nmap. */
class LiveScanCliTest {

    private static final String TELNET_XML = """
            <?xml version="1.0" encoding="UTF-8"?>
            <nmaprun scanner="nmap" args="nmap" version="7.80">
              <host><status state="up"/>
                <address addr="172.20.10.4" addrtype="ipv4"/>
                <address addr="AA:BB:CC:DD:EE:FF" addrtype="mac" vendor="Intel Corporate"/>
                <ports>
                  <port protocol="tcp" portid="23"><state state="open"/><service name="telnet"/></port>
                </ports>
              </host>
            </nmaprun>
            """;

    @TempDir
    Path tmp;

    private final ByteArrayOutputStream outBytes = new ByteArrayOutputStream();
    private final ByteArrayOutputStream errBytes = new ByteArrayOutputStream();
    private final AtomicInteger nmapCalls = new AtomicInteger();

    private String ssid = "RSH-devspark";
    private NmapRunner runner = (target, context, confirm) -> {
        nmapCalls.incrementAndGet();
        throw new AssertionError("nmap nu trebuie pornit in acest test");
    };

    private int run(String... args) {
        LiveScanCli.Components components = new LiveScanCli.Components() {
            @Override
            public TeamHotspot hotspot(Map<String, String> settings) {
                return new TeamHotspot(() -> NetworkInfo.of("Wi-Fi", "172.20.10.2", "172.20.10.0/28",
                        "172.20.10.1", ssid), settings.getOrDefault(LiveScanCli.TEAM_NAME, "devspark"),
                        settings.getOrDefault(LiveScanCli.ALLOWLIST, ""));
            }

            @Override
            public NmapRunner runner(Map<String, String> settings) {
                return runner;
            }
        };
        return new LiveScanCli(components).run(args,
                new PrintStream(outBytes, true, StandardCharsets.UTF_8),
                new PrintStream(errBytes, true, StandardCharsets.UTF_8));
    }

    private String out() {
        return outBytes.toString(StandardCharsets.UTF_8);
    }

    private String err() {
        return errBytes.toString(StandardCharsets.UTF_8);
    }

    private void assertDenied(String code, String... args) {
        assertEquals(LiveScanCli.EXIT_DENIED, run(args), out() + err());
        assertTrue(out().startsWith("DENIED " + code), out());
        assertEquals(0, nmapCalls.get(), "nmap pornit desi guardrail-ul a refuzat");
        assertFalse(Files.exists(tmp.resolve("out").resolve("findings.csv")));
    }

    @Test
    void withoutConfirmIsRefusedBeforeNmap() {
        assertDenied("CONFIRM_REQUIRED", "172.20.10.4", "--out", tmp.resolve("out").toString());
    }

    @Test
    void publicIpIsRefused() {
        assertDenied("PUBLIC_IP", "8.8.8.8", "--confirm", "--out", tmp.resolve("out").toString());
    }

    @Test
    void hostnameIsRefused() {
        assertDenied("INVALID_TARGET", "router.local", "--confirm", "--out", tmp.resolve("out").toString());
    }

    @Test
    void wholeSlash24AgainstActiveSlash28IsOutOfScope() {
        assertDenied("OUT_OF_SCOPE", "172.20.10.0/24", "--confirm", "--out", tmp.resolve("out").toString());
    }

    @Test
    void privateNetworkOutsideTheHotspotIsOutOfScope() {
        assertDenied("OUT_OF_SCOPE", "192.168.50.10", "--confirm", "--out", tmp.resolve("out").toString());
    }

    @Test
    void wrongSsidIsRefused() {
        ssid = "UnivBuc Free";
        assertDenied("NOT_TEAM_HOTSPOT", "172.20.10.4", "--confirm", "--out", tmp.resolve("out").toString());
    }

    @Test
    void teamNameComesFromConfiguration() {
        // Alta echipa configurata: RSH-devspark nu mai este hotspot-ul echipei.
        assertDenied("NOT_TEAM_HOTSPOT", "172.20.10.4", "--confirm", "--out", tmp.resolve("out").toString(),
                "--cyberquest.team-name=altechipa");
    }

    @Test
    void allowedScanWritesOfficialCsvFiles() throws Exception {
        runner = (target, context, confirm) -> {
            nmapCalls.incrementAndGet();
            // Runner-ul real verifica din nou guardrail-ul: contextul si confirmarea trebuie transmise.
            GuardDecision again = ScopeGuard.check(target, context, confirm);
            assertTrue(again.allowed(), again.code().name());
            try {
                Path xml = tmp.resolve("live-test.xml");
                Files.writeString(xml, TELNET_XML, StandardCharsets.UTF_8);
                return new NmapScanResult(again.normalizedTarget(), xml);
            } catch (Exception e) {
                throw new IllegalStateException(e);
            }
        };
        Path outDir = tmp.resolve("out");

        assertEquals(LiveScanCli.EXIT_OK, run("172.20.10.4", "--confirm", "--out", outDir.toString()), err());

        assertEquals(1, nmapCalls.get());
        assertTrue(out().startsWith("ALLOWED OK"), out());
        assertTrue(out().contains("network_score: 80"), out());
        assertEquals(List.of("file,ip,port,finding_code,severity", "live-test.xml,172.20.10.4,23,TELNET_OPEN,high"),
                Files.readAllLines(outDir.resolve("findings.csv")));
        assertEquals(List.of("file,network_score", "live-test.xml,80"),
                Files.readAllLines(outDir.resolve("scores.csv")));
        assertFalse(Files.readString(outDir.resolve("findings.csv")).contains("\r"), "CSV trebuie sa foloseasca LF");
    }

    @Test
    void nmapPermissionErrorIsReportedWithItsCode() {
        runner = (target, context, confirm) -> {
            nmapCalls.incrementAndGet();
            throw NmapScanException.failed("NMAP_PERMISSION", "raw socket access denied", null);
        };

        assertEquals(LiveScanCli.EXIT_FAILED, run("172.20.10.4", "--confirm", "--out", tmp.resolve("out").toString()));
        assertTrue(err().contains("NMAP_PERMISSION"), err());
        assertFalse(Files.exists(tmp.resolve("out").resolve("findings.csv")));
    }

    @Test
    void networkChangeBeforeNmapIsAGuardDenial() {
        runner = (target, context, confirm) -> {
            nmapCalls.incrementAndGet();
            // Laptopul a trecut pe alt Wi-Fi intre cerere si pornirea nmap.
            NetworkContext changed = new NetworkContext(context.activeSubnet(), "altceva",
                    context.allowlist(), context.teamName());
            throw NmapScanException.denied(ScopeGuard.check(target, changed, confirm));
        };

        assertEquals(LiveScanCli.EXIT_DENIED, run("172.20.10.4", "--confirm", "--out", tmp.resolve("out").toString()));
        assertTrue(out().contains("DENIED NOT_TEAM_HOTSPOT"), out());
    }

    @Test
    void usageErrors() {
        assertEquals(LiveScanCli.EXIT_USAGE, run("172.20.10.4", "--confirm"));
        assertEquals(LiveScanCli.EXIT_USAGE, run("--confirm", "--out", tmp.toString()));
        assertEquals(LiveScanCli.EXIT_USAGE, run("172.20.10.4", "172.20.10.5", "--out", tmp.toString()));
        assertEquals(LiveScanCli.EXIT_USAGE, run("172.20.10.4", "--unknown", "--out", tmp.toString()));
        assertEquals(0, nmapCalls.get());
    }
}
