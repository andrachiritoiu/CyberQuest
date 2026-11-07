package ro.cyberquest.engine.guard;

import com.cyberquest.engine.CyberQuestCli;
import org.junit.jupiter.api.Test;

import java.io.ByteArrayOutputStream;
import java.io.PrintStream;
import java.nio.charset.StandardCharsets;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

/** C4: "guard-check" este subcomanda a CLI-ului principal (verificarea live nr. 4, offline). */
class GuardCheckSubcommandTest {

    private final ByteArrayOutputStream outBuf = new ByteArrayOutputStream();
    private final ByteArrayOutputStream errBuf = new ByteArrayOutputStream();
    private final PrintStream out = new PrintStream(outBuf, true, StandardCharsets.UTF_8);
    private final PrintStream err = new PrintStream(errBuf, true, StandardCharsets.UTF_8);

    private int cli(String... args) {
        return CyberQuestCli.run(args, out, err);
    }

    @Test
    void publicIpIsDeniedThroughMainCli() {
        assertEquals(2, cli("guard-check", "8.8.8.8", "--subnet", "192.168.1.0/24", "--ssid", "RSH-devspark", "--confirm"));
        assertTrue(outBuf.toString(StandardCharsets.UTF_8).startsWith("DENIED PUBLIC_IP"));
    }

    @Test
    void privateNetworkOutsideHotspotIsDenied() {
        assertEquals(2, cli("guard-check", "10.0.0.0/24", "--subnet", "192.168.1.0/24", "--ssid", "RSH-devspark", "--confirm"));
        assertTrue(outBuf.toString(StandardCharsets.UTF_8).startsWith("DENIED OUT_OF_SCOPE"));
    }

    @Test
    void teamHotspotIsAllowed() {
        assertEquals(0, cli("guard-check", "192.168.1.0/24", "--subnet", "192.168.1.0/24", "--ssid", "RSH-devspark", "--confirm"));
    }

    @Test
    void batchUsageIsUnchanged() {
        assertEquals(2, cli("only-one-argument"));
        assertTrue(errBuf.toString(StandardCharsets.UTF_8).contains("guard-check"));
    }
}
