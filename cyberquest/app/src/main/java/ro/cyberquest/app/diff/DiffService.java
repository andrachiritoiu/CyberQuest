package ro.cyberquest.app.diff;

import com.cyberquest.engine.export.IpOrder;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import ro.cyberquest.app.api.ApiException;
import ro.cyberquest.app.diff.ScanDiff.DeviceChange;
import ro.cyberquest.app.diff.ScanDiff.DeviceRef;
import ro.cyberquest.app.diff.ScanDiff.FindingRef;
import ro.cyberquest.app.diff.ScanDiff.PortRef;
import ro.cyberquest.app.history.ScanRepository;
import ro.cyberquest.app.model.DeviceView;
import ro.cyberquest.app.model.FindingView;
import ro.cyberquest.app.model.PortView;
import ro.cyberquest.app.model.ScanRecord;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;

/** Before/after intre doua scanari salvate (C5). Logica pura in {@link #diff}; fara calcul de scor. */
@Service
public class DiffService {

    private static final Comparator<Integer> PORT_NUM = Comparator.nullsFirst(Comparator.naturalOrder());
    private static final Comparator<String> TEXT = Comparator.nullsLast(Comparator.naturalOrder());

    private final ScanRepository scans;

    public DiffService(ScanRepository scans) {
        this.scans = scans;
    }

    /** Pentru API: incarca, valideaza si compara. */
    public ScanDiff compare(long beforeId, long afterId) {
        ScanRecord before = scans.findById(beforeId).orElseThrow(() -> ApiException.notFound("scanarea " + beforeId));
        ScanRecord after = scans.findById(afterId).orElseThrow(() -> ApiException.notFound("scanarea " + afterId));
        if (beforeId == afterId) {
            throw ApiException.badRequest("SAME_SCAN",
                    "Alege două scanări diferite pentru comparație.",
                    "Choose two different scans to compare.");
        }
        for (ScanRecord s : List.of(before, after)) {
            if (!ScanRecord.DONE.equals(s.status())) {
                throw new ApiException(HttpStatus.CONFLICT, "SCAN_NOT_COMPLETE",
                        "Scanarea " + s.scanId() + " nu s-a terminat cu succes și nu poate fi comparată.",
                        "Scan " + s.scanId() + " did not complete successfully and cannot be compared.");
            }
        }
        return diff(before, after);
    }

    public static ScanDiff diff(ScanRecord before, ScanRecord after) {
        Map<String, DeviceView> b = byIp(before.devices());
        Map<String, DeviceView> a = byIp(after.devices());

        List<DeviceRef> devicesNew = new ArrayList<>();
        List<DeviceRef> devicesGone = new ArrayList<>();
        List<DeviceChange> possibleChange = new ArrayList<>();
        for (DeviceView d : a.values()) {
            if (!b.containsKey(d.ip())) {
                devicesNew.add(ref(d));
            } else if (differs(b.get(d.ip()), d)) {
                possibleChange.add(new DeviceChange(d.ip(), ref(b.get(d.ip())), ref(d)));
            }
        }
        for (DeviceView d : b.values()) {
            if (!a.containsKey(d.ip())) {
                devicesGone.add(ref(d));
            }
        }

        // Porturi: doar dispozitivele prezente in ambele scanari. Starea de dupa este
        // pastrata pentru a distinge "closed" de "lipsa" si de starile inconcludente.
        List<PortRef> opened = new ArrayList<>();
        List<PortRef> closed = new ArrayList<>();
        for (String ip : intersection(b, a)) {
            Map<String, PortView> beforePorts = byPort(b.get(ip));
            Map<String, PortView> afterPorts = byPort(a.get(ip));
            Set<String> keys = new LinkedHashSet<>(beforePorts.keySet());
            keys.addAll(afterPorts.keySet());
            for (String key : keys) {
                PortView beforePort = beforePorts.get(key);
                PortView afterPort = afterPorts.get(key);
                boolean beforeOpen = beforePort != null && "open".equals(beforePort.state());
                boolean afterOpen = afterPort != null && "open".equals(afterPort.state());
                if (beforeOpen && !afterOpen) {
                    closed.add(new PortRef(ip, beforePort.port(), beforePort.protocol(),
                            beforePort.service(), "open",
                            afterPort == null ? null : afterPort.state()));
                } else if (!beforeOpen && afterOpen) {
                    opened.add(new PortRef(ip, afterPort.port(), afterPort.protocol(),
                            afterPort.service(), beforePort == null ? null : beforePort.state(), "open"));
                }
            }
        }
        List<PortRef> confirmedClosed = new ArrayList<>(closed.stream()
                .filter(port -> "closed".equals(port.stateAfter())).toList());
        List<PortRef> noLongerOpen = new ArrayList<>(closed.stream()
                .filter(port -> port.stateAfter() == null).toList());
        List<PortRef> inconclusive = new ArrayList<>(closed.stream()
                .filter(port -> port.stateAfter() != null && !"closed".equals(port.stateAfter())).toList());

        Map<String, FindingRef> fb = findings(before.findings());
        Map<String, FindingRef> fa = findings(after.findings());
        List<FindingRef> resolved = new ArrayList<>();
        List<FindingRef> persistent = new ArrayList<>();
        List<FindingRef> unverified = new ArrayList<>();
        for (Map.Entry<String, FindingRef> e : fb.entrySet()) {
            if (fa.containsKey(e.getKey())) {
                persistent.add(fa.get(e.getKey()));
            } else {
                (a.containsKey(e.getValue().ip()) ? resolved : unverified).add(e.getValue());
            }
        }
        List<FindingRef> added = minus(fa, fb);

        Integer sb = before.networkScore();
        Integer sa = after.networkScore();
        Integer delta = sb == null || sa == null ? null : sa - sb;
        String trend = delta == null ? null : delta > 0 ? "up" : delta < 0 ? "down" : "same";

        Comparator<DeviceRef> deviceOrder = Comparator.comparing(DeviceRef::ip, IpOrder.COMPARATOR);
        Comparator<PortRef> portOrder = Comparator.comparing(PortRef::ip, IpOrder.COMPARATOR)
                .thenComparingInt(PortRef::port).thenComparing(PortRef::protocol, TEXT);
        Comparator<FindingRef> findingOrder = Comparator.comparing(FindingRef::ip, IpOrder.COMPARATOR)
                .thenComparing(FindingRef::port, PORT_NUM).thenComparing(FindingRef::protocol, TEXT)
                .thenComparing(FindingRef::code, TEXT);
        devicesNew.sort(deviceOrder);
        devicesGone.sort(deviceOrder);
        possibleChange.sort(Comparator.comparing(DeviceChange::ip, IpOrder.COMPARATOR));
        opened.sort(portOrder);
        closed.sort(portOrder);
        confirmedClosed.sort(portOrder);
        noLongerOpen.sort(portOrder);
        inconclusive.sort(portOrder);
        resolved.sort(findingOrder);
        persistent.sort(findingOrder);
        added.sort(findingOrder);
        unverified.sort(findingOrder);

        return new ScanDiff(before.scanId(), after.scanId(), sb, sa, delta, trend,
                devicesNew, devicesGone, possibleChange, opened, closed,
                confirmedClosed, noLongerOpen, inconclusive,
                resolved, persistent, added, unverified);
    }

    /** Doar valori prezente in ambele scanari si diferite: o valoare lipsa nu inseamna alt dispozitiv. */
    static boolean differs(DeviceView before, DeviceView after) {
        return conflict(before.hostname(), after.hostname())
                || conflict(before.vendor(), after.vendor())
                || conflict(before.macMasked(), after.macMasked());
    }

    private static boolean conflict(String x, String y) {
        return x != null && y != null && !x.isBlank() && !y.isBlank() && !x.equals(y);
    }

    private static Map<String, DeviceView> byIp(List<DeviceView> devices) {
        Map<String, DeviceView> map = new LinkedHashMap<>();
        for (DeviceView d : devices) {
            if (d.ip() != null) {
                map.putIfAbsent(d.ip(), d);
            }
        }
        return map;
    }

    private static DeviceRef ref(DeviceView d) {
        return new DeviceRef(d.ip(), d.hostname(), d.vendor(), d.macMasked(), d.type());
    }

    private static List<String> intersection(Map<String, DeviceView> before, Map<String, DeviceView> after) {
        List<String> shared = new ArrayList<>();
        for (String ip : before.keySet()) {
            if (after.containsKey(ip)) shared.add(ip);
        }
        return shared;
    }

    private static Map<String, PortView> byPort(DeviceView device) {
        Map<String, PortView> map = new LinkedHashMap<>();
        for (PortView port : device.ports()) {
            map.putIfAbsent(port.port() + "|" + port.protocol(), port);
        }
        return map;
    }

    private static Map<String, FindingRef> findings(List<FindingView> findings) {
        Map<String, FindingRef> map = new LinkedHashMap<>();
        for (FindingView f : findings) {
            map.putIfAbsent(key(f.ip(), f.code(), f.port(), f.protocol()),
                    new FindingRef(f.ip(), f.port(), f.protocol(), f.code(), f.severity(), f.points()));
        }
        return map;
    }

    /** Cheia unui finding: (ip, cod, port, protocol). Folosita si pentru notificari. */
    public static String key(String ip, String code, Integer port, String protocol) {
        return ip + "|" + code + "|" + Objects.toString(port, "") + "|" + Objects.toString(protocol, "");
    }

    private static <T> List<T> minus(Map<String, T> from, Map<String, T> remove) {
        List<T> out = new ArrayList<>();
        for (Map.Entry<String, T> e : from.entrySet()) {
            if (!remove.containsKey(e.getKey())) {
                out.add(e.getValue());
            }
        }
        return out;
    }
}
