package ro.cyberquest.engine.guard;

import org.junit.jupiter.api.Test;

import java.io.ByteArrayOutputStream;
import java.io.PrintStream;
import java.nio.charset.StandardCharsets;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class GuardCheckCommandTest {

    private final ByteArrayOutputStream buffer = new ByteArrayOutputStream();
    private final PrintStream out = new PrintStream(buffer, true, StandardCharsets.UTF_8);

    private String output() {
        return buffer.toString(StandardCharsets.UTF_8);
    }

    @Test
    void publicIpIsDenied() {
        int code = GuardCheckCommand.run(new String[]{"8.8.8.8", "--subnet", "192.168.1.0/24", "--ssid", "RSH-devspark", "--confirm"}, out);
        assertEquals(GuardCheckCommand.EXIT_DENIED, code);
        assertTrue(output().startsWith("DENIED PUBLIC_IP"), output());
    }

    @Test
    void privateNetworkOutsideHotspotIsDenied() {
        int code = GuardCheckCommand.run(new String[]{"192.168.50.0/24", "--subnet", "192.168.1.0/24", "--ssid", "RSH-devspark", "--confirm"}, out);
        assertEquals(GuardCheckCommand.EXIT_DENIED, code);
        assertTrue(output().startsWith("DENIED OUT_OF_SCOPE"), output());
    }

    @Test
    void hotspotTargetIsAllowed() {
        int code = GuardCheckCommand.run(new String[]{"192.168.1.0/24", "--subnet", "192.168.1.0/24", "--ssid", "RSH-devspark", "--confirm"}, out);
        assertEquals(GuardCheckCommand.EXIT_ALLOWED, code);
        assertTrue(output().startsWith("ALLOWED OK"), output());
    }

    @Test
    void missingConfirmIsDenied() {
        int code = GuardCheckCommand.run(new String[]{"192.168.1.5", "--subnet", "192.168.1.0/24", "--ssid", "RSH-devspark"}, out);
        assertEquals(GuardCheckCommand.EXIT_DENIED, code);
        assertTrue(output().startsWith("DENIED CONFIRM_REQUIRED"), output());
    }

    @Test
    void oldNumericHotspotIsDenied() {
        int code = GuardCheckCommand.run(new String[]{"192.168.1.5", "--subnet", "192.168.1.0/24", "--ssid", "RSH-12", "--confirm"}, out);
        assertEquals(GuardCheckCommand.EXIT_DENIED, code);
        assertTrue(output().startsWith("DENIED NOT_TEAM_HOTSPOT"), output());
        assertTrue(output().contains("RSH-devspark"), output());
    }

    @Test
    void teamOptionChangesTheExpectedHotspot() {
        int code = GuardCheckCommand.run(new String[]{"192.168.1.5", "--subnet", "192.168.1.0/24",
                "--ssid", "RSH-altechipa", "--team", "altechipa", "--confirm"}, out);
        assertEquals(GuardCheckCommand.EXIT_ALLOWED, code);
        assertEquals(GuardCheckCommand.EXIT_USAGE, GuardCheckCommand.run(new String[]{"1.2.3.4", "--team"}, out));
    }

    @Test
    void badUsage() {
        assertEquals(GuardCheckCommand.EXIT_USAGE, GuardCheckCommand.run(new String[]{}, out));
        assertEquals(GuardCheckCommand.EXIT_USAGE, GuardCheckCommand.run(new String[]{"1.2.3.4", "--subnet"}, out));
        assertEquals(GuardCheckCommand.EXIT_USAGE, GuardCheckCommand.run(new String[]{"1.2.3.4", "--weird"}, out));
    }
}
