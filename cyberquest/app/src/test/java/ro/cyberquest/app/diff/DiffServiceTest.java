package ro.cyberquest.app.diff;

import org.junit.jupiter.api.Test;
import ro.cyberquest.app.model.DeviceView;
import ro.cyberquest.app.model.FindingView;
import ro.cyberquest.app.model.PortView;
import ro.cyberquest.app.model.ScanRecord;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

class DiffServiceTest {

    private static PortView open(int port, String service) {
        return new PortView(port, "tcp", "open", service, null, null, null, null);
    }

    private static PortView port(int number, String state, String service) {
        return new PortView(number, "tcp", state, service, null, null, null, null);
    }

    private static FindingView f(String ip, Integer port, String code, String severity, int points) {
        return new FindingView(ip, port, port == null ? null : "tcp", code, severity, points, null, null, null);
    }

    private static ScanRecord scan(long id, Integer score, List<DeviceView> devices, List<FindingView> findings) {
        return new ScanRecord(id, ScanRecord.DONE, null, ScanRecord.SOURCE_IMPORT, "x.xml", null, "t", score,
                null, null, devices, findings);
    }

    @Test
    void fullBeforeAfter() {
        ScanRecord before = scan(1, 30, List.of(
                new DeviceView("192.168.1.1", "AA:BB:CC:xx:xx:xx", "TP-Link", "router", "router",
                        List.of(open(23, "telnet"), open(22, "ssh"))),
                new DeviceView("192.168.1.30", "DD:EE:FF:xx:xx:xx", "Dell", "office-pc", "computer",
                        List.of(open(445, "microsoft-ds"))),
                new DeviceView("192.168.1.50", null, "Hikvision", null, "camera", List.of(open(554, "rtsp")))),
                List.of(f("192.168.1.1", 23, "TELNET_OPEN", "high", 20),
                        f("192.168.1.1", 22, "SSH_OPEN", "info", 0),
                        f("192.168.1.30", 445, "SMB_EXPOSED", "medium", 10),
                        f("192.168.1.50", 554, "CAMERA_STREAM_EXPOSED", "high", 20)));
        ScanRecord after = scan(2, 70, List.of(
                new DeviceView("192.168.1.1", "AA:BB:CC:xx:xx:xx", "TP-Link", "router", "router",
                        List.of(open(22, "ssh"))),
                // acelasi IP, alt hostname si alt vendor: posibil alt dispozitiv
                new DeviceView("192.168.1.30", "DD:EE:FF:xx:xx:xx", "Lenovo", "kid-laptop", "computer",
                        List.of(open(445, "microsoft-ds"), open(3389, "ms-wbt-server"))),
                new DeviceView("192.168.1.60", null, "HP", null, "printer", List.of(open(9100, "jetdirect")))),
                List.of(f("192.168.1.1", 22, "SSH_OPEN", "info", 0),
                        f("192.168.1.30", 445, "SMB_EXPOSED", "medium", 10),
                        f("192.168.1.30", 3389, "RDP_EXPOSED", "high", 20),
                        f("192.168.1.60", 9100, "PRINTER_RAW_EXPOSED", "low", 5)));

        ScanDiff d = DiffService.diff(before, after);

        assertEquals(30, d.scoreBefore());
        assertEquals(70, d.scoreAfter());
        assertEquals(40, d.scoreDelta());
        assertEquals("up", d.scoreTrend());
        assertEquals(List.of("192.168.1.60"), d.devicesNew().stream().map(ScanDiff.DeviceRef::ip).toList());
        assertEquals(List.of("192.168.1.50"), d.devicesGone().stream().map(ScanDiff.DeviceRef::ip).toList());
        assertEquals(1, d.devicesPossibleChange().size());
        assertEquals("office-pc", d.devicesPossibleChange().get(0).before().hostname());
        assertEquals("kid-laptop", d.devicesPossibleChange().get(0).after().hostname());

        assertEquals(List.of("192.168.1.30:3389"), d.portsOpened().stream().map(p -> p.ip() + ":" + p.port()).toList());
        assertEquals(List.of("192.168.1.1:23"), d.portsClosed().stream().map(p -> p.ip() + ":" + p.port()).toList());
        assertEquals(List.of("192.168.1.1:23"),
                d.portsNoLongerOpen().stream().map(p -> p.ip() + ":" + p.port()).toList());
        assertTrue(d.portsConfirmedClosed().isEmpty());
        assertTrue(d.portsInconclusive().isEmpty());

        assertEquals(List.of("SSH_OPEN", "SMB_EXPOSED"),
                d.findingsPersistent().stream().map(ScanDiff.FindingRef::code).toList());
        assertEquals(List.of("TELNET_OPEN"), d.findingsResolved().stream().map(ScanDiff.FindingRef::code).toList());
        assertEquals(List.of("RDP_EXPOSED", "PRINTER_RAW_EXPOSED"),
                d.findingsNew().stream().map(ScanDiff.FindingRef::code).toList());
        // camera a disparut: nu spunem ca problema ei e rezolvata
        assertEquals(List.of("CAMERA_STREAM_EXPOSED"),
                d.findingsUnverified().stream().map(ScanDiff.FindingRef::code).toList());
    }

    @Test
    void identicalScansHaveNoChanges() {
        ScanRecord a = scan(1, 80, List.of(new DeviceView("192.168.1.1", null, null, null, null,
                List.of(open(23, "telnet")))), List.of(f("192.168.1.1", 23, "TELNET_OPEN", "high", 20)));
        ScanRecord b = scan(2, 80, a.devices(), a.findings());
        ScanDiff d = DiffService.diff(a, b);
        assertEquals(0, d.scoreDelta());
        assertEquals("same", d.scoreTrend());
        assertTrue(d.devicesNew().isEmpty() && d.devicesGone().isEmpty() && d.devicesPossibleChange().isEmpty());
        assertTrue(d.portsOpened().isEmpty() && d.portsClosed().isEmpty());
        assertTrue(d.findingsResolved().isEmpty() && d.findingsNew().isEmpty() && d.findingsUnverified().isEmpty());
    }

    @Test
    void missingMetadataIsNotAChange() {
        DeviceView withName = new DeviceView("192.168.1.5", null, "Dell", "pc", null, List.of());
        DeviceView withoutName = new DeviceView("192.168.1.5", null, null, null, null, List.of());
        assertTrue(DiffService.diff(scan(1, 100, List.of(withName), List.of()),
                scan(2, 100, List.of(withoutName), List.of())).devicesPossibleChange().isEmpty());
    }

    @Test
    void missingScoreGivesNoTrend() {
        ScanDiff d = DiffService.diff(scan(1, null, List.of(), List.of()), scan(2, 90, List.of(), List.of()));
        assertNull(d.scoreDelta());
        assertNull(d.scoreTrend());
    }

    @Test
    void portStatesAreClassifiedFromEvidence() {
        DeviceView before = new DeviceView("192.168.1.1", null, null, null, null, List.of(
                port(23, "open", "telnet"), port(80, "open", "http"),
                port(443, "open", "https"), port(8080, "open", "http"),
                port(25, "closed", "smtp")));
        DeviceView after = new DeviceView("192.168.1.1", null, null, null, null, List.of(
                port(23, "closed", "telnet"), port(80, "filtered", "http"),
                port(443, "open|filtered", "https"),
                port(25, "open", "smtp"), port(26, "open", "unknown")));

        ScanDiff d = DiffService.diff(scan(1, 100, List.of(before), List.of()),
                scan(2, 100, List.of(after), List.of()));

        assertEquals(List.of(23), ports(d.portsConfirmedClosed()));
        assertEquals(List.of(8080), ports(d.portsNoLongerOpen()));
        assertEquals(List.of(80, 443), ports(d.portsInconclusive()));
        assertEquals(List.of(25, 26), ports(d.portsOpened()));
        assertEquals("closed", d.portsOpened().get(0).stateBefore());
        assertNull(d.portsOpened().get(1).stateBefore());
        assertEquals(4, d.portsClosed().size());
    }

    @Test
    void scoreRegressionIsReported() {
        ScanDiff d = DiffService.diff(scan(1, 80, List.of(), List.of()), scan(2, 50, List.of(), List.of()));
        assertEquals(-30, d.scoreDelta());
        assertEquals("down", d.scoreTrend());
    }

    private static List<Integer> ports(List<ScanDiff.PortRef> refs) {
        return refs.stream().map(ScanDiff.PortRef::port).toList();
    }

    @Test
    void protocolsAreDistinct() {
        DeviceView tcp = new DeviceView("192.168.1.1", null, null, null, null,
                List.of(new PortView(53, "tcp", "open", "domain", null, null, null, null)));
        DeviceView udp = new DeviceView("192.168.1.1", null, null, null, null,
                List.of(new PortView(53, "udp", "open", "domain", null, null, null, null)));
        ScanDiff d = DiffService.diff(scan(1, 100, List.of(tcp), List.of()), scan(2, 100, List.of(udp), List.of()));
        assertEquals("udp", d.portsOpened().get(0).protocol());
        assertEquals("tcp", d.portsClosed().get(0).protocol());
    }
}
