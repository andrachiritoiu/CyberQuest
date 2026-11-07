package ro.cyberquest.app.analysis;

import org.junit.jupiter.api.Test;
import ro.cyberquest.app.model.FindingView;
import ro.cyberquest.app.model.MostDangerous;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

class PriorityPickerTest {

    private static FindingView f(String ip, Integer port, String code, int points) {
        return new FindingView(ip, port, port == null ? null : "tcp", code, "x", points, null, null, null);
    }

    @Test
    void noPointsMeansNoAnswer() {
        assertNull(PriorityPicker.pick(List.of()));
        assertNull(PriorityPicker.pick(List.of(f("192.168.1.1", 22, "SSH_OPEN", 0))));
    }

    @Test
    void deviceWithMostLostPointsWins() {
        // .30 pierde 10 + 10 = 20, .1 pierde 20 + 0 = 20, .7 pierde 10: egalitate la suma -> cel mai grav finding (.1)
        MostDangerous top = PriorityPicker.pick(List.of(
                f("192.168.1.30", 445, "SMB_EXPOSED", 10),
                f("192.168.1.30", 21, "FTP_CLEARTEXT", 10),
                f("192.168.1.1", 23, "TELNET_OPEN", 20),
                f("192.168.1.1", 22, "SSH_OPEN", 0),
                f("192.168.1.7", 1883, "MQTT_EXPOSED", 10)));
        assertEquals(new MostDangerous("192.168.1.1", "TELNET_OPEN"), top);
    }

    @Test
    void firstFixFollowsPointsThenCatalogOrder() {
        // Ambele 10 puncte: FTP_CLEARTEXT este inaintea SMB_EXPOSED in catalogul oficial.
        MostDangerous top = PriorityPicker.pick(List.of(
                f("192.168.1.30", 445, "SMB_EXPOSED", 10),
                f("192.168.1.30", 21, "FTP_CLEARTEXT", 10),
                f("192.168.1.30", 3306, "DB_EXPOSED", 20)));
        assertEquals(new MostDangerous("192.168.1.30", "DB_EXPOSED"), top);

        top = PriorityPicker.pick(List.of(
                f("192.168.1.30", 445, "SMB_EXPOSED", 10),
                f("192.168.1.30", 21, "FTP_CLEARTEXT", 10)));
        assertEquals("FTP_CLEARTEXT", top.code());
    }

    @Test
    void fullTieUsesLowestNumericIp() {
        MostDangerous top = PriorityPicker.pick(List.of(
                f("192.168.1.10", 23, "TELNET_OPEN", 20),
                f("192.168.1.9", 23, "TELNET_OPEN", 20)));
        assertEquals("192.168.1.9", top.ip());
    }

    @Test
    void inputOrderDoesNotMatter() {
        List<FindingView> list = new ArrayList<>(List.of(
                f("192.168.1.30", 445, "SMB_EXPOSED", 10),
                f("192.168.1.30", 21, "FTP_CLEARTEXT", 10),
                f("192.168.1.10", 23, "TELNET_OPEN", 20),
                f("192.168.1.9", 5900, "VNC_EXPOSED", 20),
                f("192.168.1.9", null, "UNKNOWN_DEVICE", 5)));
        MostDangerous expected = PriorityPicker.pick(list);
        for (int i = 0; i < 10; i++) {
            Collections.shuffle(list, new java.util.Random(i));
            assertEquals(expected, PriorityPicker.pick(list));
        }
        assertEquals(new MostDangerous("192.168.1.9", "VNC_EXPOSED"), expected);
    }
}
