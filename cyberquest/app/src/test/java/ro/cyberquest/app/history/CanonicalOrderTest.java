package ro.cyberquest.app.history;

import org.junit.jupiter.api.Test;
import ro.cyberquest.app.model.DeviceView;
import ro.cyberquest.app.model.FindingView;
import ro.cyberquest.app.model.PortView;
import ro.cyberquest.app.model.ScanData;

import java.util.List;
import java.util.Locale;

import static org.junit.jupiter.api.Assertions.assertEquals;

class CanonicalOrderTest {

    private static ScanData shuffled() {
        DeviceView ten = new DeviceView("192.168.1.10", null, null, null, null,
                List.of(new PortView(80, "tcp", "open", "http", null, null, null, null),
                        new PortView(53, "udp", "open", "domain", null, null, null, null),
                        new PortView(53, "tcp", "open", "domain", null, null, null, null)));
        DeviceView two = new DeviceView("192.168.1.2", null, null, null, null, List.of());
        return new ScanData("V1.xml", null, null, null, null, List.of(ten, two), List.of(
                new FindingView("192.168.1.10", 80, "tcp", "HTTP_ADMIN_CLEARTEXT", "Medium", 10, null, null, null),
                new FindingView("192.168.1.2", 23, "tcp", "TELNET_OPEN", "High", 20, null, null, null),
                new FindingView("192.168.1.10", null, null, "UNKNOWN_DEVICE", "Low", 5, null, null, null),
                new FindingView("192.168.1.10", 23, "tcp", "TELNET_OPEN", "High", 20, null, null, null)));
    }

    @Test
    void devicesPortsAndFindingsAreSortedNumerically() {
        ScanData s = ScanRepository.canonicalOrder(shuffled());

        assertEquals(List.of("192.168.1.2", "192.168.1.10"), s.devices().stream().map(DeviceView::ip).toList());
        assertEquals(List.of("53/tcp", "53/udp", "80/tcp"),
                s.devices().get(1).ports().stream().map(p -> p.port() + "/" + p.protocol()).toList());
        assertEquals(List.of("192.168.1.2:23:TELNET_OPEN", "192.168.1.10:null:UNKNOWN_DEVICE",
                        "192.168.1.10:23:TELNET_OPEN", "192.168.1.10:80:HTTP_ADMIN_CLEARTEXT"),
                s.findings().stream().map(f -> f.ip() + ":" + f.port() + ":" + f.code()).toList());
    }

    @Test
    void orderIsTheSameInEveryLocale() {
        Locale original = Locale.getDefault();
        try {
            Locale.setDefault(Locale.ROOT);
            ScanData expected = ScanRepository.canonicalOrder(shuffled());
            for (String tag : List.of("tr-TR", "ro-RO", "de-DE", "en-US")) {
                Locale.setDefault(Locale.forLanguageTag(tag));
                assertEquals(expected, ScanRepository.canonicalOrder(shuffled()), tag);
            }
        } finally {
            Locale.setDefault(original);
        }
    }
}
