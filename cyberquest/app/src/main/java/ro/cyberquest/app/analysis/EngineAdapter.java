package ro.cyberquest.app.analysis;

import com.cyberquest.engine.Device;
import com.cyberquest.engine.Finding;
import com.cyberquest.engine.NmapParseException;
import com.cyberquest.engine.NmapXmlParser;
import com.cyberquest.engine.Port;
import com.cyberquest.engine.analysis.DetectionEngine;
import com.cyberquest.engine.analysis.DeviceClassifier;
import com.cyberquest.engine.analysis.NetworkScorer;
import com.cyberquest.engine.analysis.OfficialDetectionRules;
import com.cyberquest.engine.analysis.RiskPrioritizer;
import org.springframework.stereotype.Component;
import ro.cyberquest.app.model.DeviceView;
import ro.cyberquest.app.model.FindingView;
import ro.cyberquest.app.model.MostDangerous;
import ro.cyberquest.app.model.PortView;
import ro.cyberquest.app.model.ScanData;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

/**
 * Singurul loc din app care apeleaza motorul lui B:
 * XML -> parser -> cele 15 reguli -> tip dispozitiv (B6) -> scor -> cel mai periculos + primul pas (B6).
 * Aplicatia nu calculeaza nimic din acestea; le ia exact cum le da motorul
 * (acelasi cod ca CLI-ul care scrie findings.csv / scores.csv).
 *
 * <p>TODO(confirm cu B): subreteaua scanarii (network) din nmaprun - acum null;
 * parse(InputStream) ca sa nu mai scriem un fisier temporar; evidenceLine pentru Scan Trace.
 */
@Component
public class EngineAdapter {

    private final NmapXmlParser parser = new NmapXmlParser();
    private final DetectionEngine engine = OfficialDetectionRules.engine();
    private final DeviceClassifier classifier = new DeviceClassifier();
    private final RiskPrioritizer prioritizer = new RiskPrioritizer();

    /**
     * Analizeaza un XML nmap deja citit in memorie.
     *
     * @throws NmapParseException fisier ilizibil, prea mare, nesigur (DOCTYPE/entitati) sau fara radacina nmaprun
     */
    public ScanData analyze(String fileName, byte[] xml) throws NmapParseException {
        return analyzeTimed(fileName, xml).data();
    }

    /** Rezultatul plus momentele etapelor, pentru Scan Trace (C7). */
    public record Analysis(ScanData data, Instant parsedAt, Instant rulesAt, Instant scoredAt,
                           int hosts, int openPorts) {
    }

    public Analysis analyzeTimed(String fileName, byte[] xml) throws NmapParseException {
        List<Device> parsed = parse(xml);
        Instant parsedAt = Instant.now();
        List<Device> analyzed = parsed.stream().map(engine::analyze).map(classifier::classify).toList();
        Instant rulesAt = Instant.now();
        int score = NetworkScorer.score(analyzed);
        MostDangerous top = prioritizer.select(analyzed)
                .map(m -> new MostDangerous(m.ip(), m.firstFixCode()))
                .orElse(null);
        Instant scoredAt = Instant.now();
        int openPorts = (int) parsed.stream().flatMap(d -> d.ports().stream())
                .filter(p -> "open".equals(p.state())).count();

        List<DeviceView> devices = new ArrayList<>(analyzed.size());
        List<FindingView> findings = new ArrayList<>();
        for (Device d : analyzed) {
            devices.add(toView(d));
            for (Finding f : d.findings()) {
                findings.add(new FindingView(d.ip(), f.port(), f.protocol(), f.code(), f.severity(),
                        f.points(), f.evidenceId(), null, limit(f.evidence())));
            }
        }

        ScanData data = new ScanData(fileName, null, score, top, top == null ? null : top.code(), devices, findings);
        return new Analysis(data, parsedAt, rulesAt, scoredAt, parsed.size(), openPorts);
    }

    /** Parser-ul lui B primeste un Path: scriem un fisier temporar si il stergem imediat. */
    private List<Device> parse(byte[] xml) throws NmapParseException {
        Path tmp = null;
        try {
            tmp = Files.createTempFile("cyberquest-", ".xml");
            Files.write(tmp, xml);
            return parser.parse(tmp);
        } catch (IOException e) {
            throw new UncheckedIOException("Nu pot scrie fisierul temporar pentru parser", e);
        } finally {
            if (tmp != null) {
                try {
                    Files.deleteIfExists(tmp);
                } catch (IOException ignored) {
                    // fisierul temporar ramane in %TEMP%; nu blocam importul pentru asta
                }
            }
        }
    }

    /** Lungimea maxima a unui text din fisier (hostname, banner, titlu, dovada) salvat si afisat. */
    public static final int MAX_TEXT_LENGTH = 1024;

    /**
     * Textul din fisier este nesigur si poate fi oricat de lung (pana la limita de 10 MB a fisierului).
     * Se taie DUPA ce motorul a aplicat regulile, deci findings si scorul nu depind de limita.
     * IP-ul si ID-ul dovezii raman neschimbate: sunt chei folosite la comparatii.
     */
    static String limit(String s) {
        if (s == null || s.length() <= MAX_TEXT_LENGTH) {
            return s;
        }
        int end = MAX_TEXT_LENGTH - 1;
        if (Character.isHighSurrogate(s.charAt(end - 1))) {
            end--; // nu taiem un caracter Unicode in doua
        }
        return s.substring(0, end) + "…";
    }

    private static DeviceView toView(Device d) {
        List<PortView> ports = new ArrayList<>(d.ports().size());
        for (Port p : d.ports()) {
            ports.add(new PortView(p.port(), limit(p.protocol()), limit(p.state()), limit(p.service()),
                    limit(p.product()), limit(p.serviceVersion()), limit(p.httpTitle()), limit(p.serviceTunnel())));
        }
        return new DeviceView(d.ip(), d.macMasked(), limit(d.vendor()), limit(d.hostname()), limit(d.deviceType()),
                ports);
    }
}
