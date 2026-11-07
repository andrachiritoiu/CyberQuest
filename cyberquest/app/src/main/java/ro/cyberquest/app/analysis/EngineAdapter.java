package ro.cyberquest.app.analysis;

import com.cyberquest.engine.Device;
import com.cyberquest.engine.Finding;
import com.cyberquest.engine.NmapParseException;
import com.cyberquest.engine.NmapXmlParser;
import com.cyberquest.engine.Port;
import com.cyberquest.engine.analysis.DetectionEngine;
import com.cyberquest.engine.analysis.DetectionRule;
import org.springframework.stereotype.Component;
import ro.cyberquest.app.model.DeviceView;
import ro.cyberquest.app.model.FindingView;
import ro.cyberquest.app.model.PortView;
import ro.cyberquest.app.model.ScanData;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;

/**
 * Singurul loc din app care apeleaza motorul lui B: XML -> parser -> reguli -> ScanData.
 * Aplicatia nu calculeaza findings, severitati sau scoruri; doar le transporta.
 *
 * <p>TODO(confirm cu B), in ordinea in care conteaza:
 * <ol>
 *   <li>catalogul celor 15 reguli ({@link #rules()} este gol acum, deci findings = []);</li>
 *   <li>scorul retelei si most_dangerous / first_fix_code (B4, B6) - acum null;</li>
 *   <li>Port fara product si title: titlul http e necesar pentru HTTP_ADMIN_CLEARTEXT;</li>
 *   <li>parse(InputStream) ca sa nu mai scriem un fisier temporar; evidenceLine pentru Scan Trace;</li>
 *   <li>subreteaua scanarii (network) din nmaprun - acum null.</li>
 * </ol>
 */
@Component
public class EngineAdapter {

    private final NmapXmlParser parser = new NmapXmlParser();
    private final DetectionEngine engine = new DetectionEngine(rules());

    /** TODO(B3): lista oficiala de reguli, in ordinea de evaluare. */
    static List<DetectionRule> rules() {
        return List.of();
    }

    /**
     * Analizeaza un XML nmap deja citit in memorie.
     *
     * @throws NmapParseException fisier ilizibil, prea mare, nesigur (DOCTYPE/entitati) sau fara radacina nmaprun
     */
    public ScanData analyze(String fileName, byte[] xml) throws NmapParseException {
        List<Device> devices = parse(xml);
        List<DeviceView> deviceViews = new ArrayList<>(devices.size());
        List<FindingView> findings = new ArrayList<>();
        for (Device parsed : devices) {
            Device analyzed = engine.analyze(parsed);
            deviceViews.add(toView(analyzed));
            for (Finding f : analyzed.findings()) {
                findings.add(new FindingView(analyzed.ip(), f.port(), f.protocol(), f.code(), f.severity(),
                        f.points(), f.evidenceId(), null, f.evidence()));
            }
        }
        // TODO(B4/B6): score, mostDangerous si firstFixCode vin din motor; aplicatia nu le calculeaza.
        return new ScanData(fileName, null, null, null, null, deviceViews, findings);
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

    private static DeviceView toView(Device d) {
        List<PortView> ports = new ArrayList<>(d.ports().size());
        for (Port p : d.ports()) {
            // B pune product + version + extrainfo in "version"; product si title nu exista inca in Port.
            ports.add(new PortView(p.port(), p.protocol(), p.state(), p.service(), null, p.version(), null));
        }
        return new DeviceView(d.ip(), d.macMasked(), d.vendor(), d.hostname(), d.deviceType(), ports);
    }
}
