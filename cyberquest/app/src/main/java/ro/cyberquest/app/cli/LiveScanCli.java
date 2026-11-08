package ro.cyberquest.app.cli;

import com.cyberquest.engine.batch.BatchAnalyzer;
import com.cyberquest.engine.batch.OfficialCsvExporter;
import ro.cyberquest.app.net.NetworkAdapter;
import ro.cyberquest.app.net.NetworkAdapterConfig;
import ro.cyberquest.app.net.TeamHotspot;
import ro.cyberquest.app.scan.NmapRunner;
import ro.cyberquest.app.scan.NmapScanException;
import ro.cyberquest.app.scan.NmapScanResult;
import ro.cyberquest.app.scan.NmapXmlMerger;
import ro.cyberquest.app.scan.ProcessBuilderRunner;
import ro.cyberquest.app.scan.ProcessNmapRunner;
import ro.cyberquest.engine.guard.GuardDecision;
import ro.cyberquest.engine.guard.NetworkContext;
import ro.cyberquest.engine.guard.ScopeGuard;

import java.io.IOException;
import java.io.PrintStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.Comparator;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import java.util.stream.Stream;

/**
 * Scanare live din linia de comanda (FR-15), fara UI si fara Spring (nu atinge baza de date):
 *
 * <pre>
 * java -jar app/target/cyberquest.jar live &lt;tinta&gt; --confirm --out &lt;director&gt;
 *      [--cyberquest.nmap.binary=...] [--cyberquest.team-name=...] [--cyberquest.scan.allowlist=...]
 * </pre>
 *
 * Acelasi lant ca POST /api/scans/live: reteaua reala (adaptorul auto) -> {@link TeamHotspot} ->
 * {@link ScopeGuard} (refuz inainte de orice proces) -> {@link ProcessNmapRunner} (verifica din nou
 * guardrail-ul cu reteaua detectata chiar inainte de nmap; optiunile nmap oficiale) -> acelasi motor si
 * acelasi exportor CSV ca batch-ul offline. Fara {@code --confirm} scanarea este refuzata (CONFIRM_REQUIRED).
 *
 * <p>Configurarea urmeaza regulile aplicatiei: argument {@code --cheie=valoare}, apoi proprietate de sistem,
 * apoi variabila de mediu (ex. CYBERQUEST_TEAM_NAME), apoi valoarea implicita din application.properties.
 *
 * <p>Coduri de iesire: 0 = scanare si export reusite, 2 = refuz guardrail, 1 = eroare nmap/export,
 * 64 = utilizare gresita.
 */
public final class LiveScanCli {

    public static final int EXIT_OK = 0;
    public static final int EXIT_FAILED = 1;
    public static final int EXIT_DENIED = 2;
    public static final int EXIT_USAGE = 64;

    static final String TEAM_NAME = "cyberquest.team-name";
    static final String ALLOWLIST = "cyberquest.scan.allowlist";
    static final String NMAP_BINARY = "cyberquest.nmap.binary";
    static final String NMAP_OUTPUT_DIR = "cyberquest.nmap.output-dir";
    static final String NMAP_TCP_VERSION_LIGHT = "cyberquest.nmap.tcp-version-light";
    static final String LIVE_DISCOVERY = "cyberquest.live.discovery-enabled";

    /** Construieste componentele reale dupa configurare (separat, ca testele sa foloseasca dubluri). */
    interface Components {
        TeamHotspot hotspot(Map<String, String> settings);

        NmapRunner runner(Map<String, String> settings);
    }

    private final Components components;

    public LiveScanCli() {
        this(new RealComponents());
    }

    LiveScanCli(Components components) {
        this.components = components;
    }

    public static void main(String[] args) {
        System.exit(new LiveScanCli().run(args, System.out, System.err));
    }

    /** @param args argumentele de dupa subcomanda {@code live} */
    public int run(String[] args, PrintStream out, PrintStream err) {
        String target = null;
        Path outDir = null;
        boolean confirm = false;
        Map<String, String> overrides = new HashMap<>();
        for (int i = 0; i < args.length; i++) {
            String a = args[i];
            if ("--confirm".equals(a)) {
                confirm = true;
            } else if ("--out".equals(a)) {
                if (++i >= args.length) {
                    return usage(err);
                }
                outDir = Path.of(args[i]);
            } else if (a.startsWith("--cyberquest.") && a.indexOf('=') > 2) {
                int eq = a.indexOf('=');
                overrides.put(a.substring(2, eq), a.substring(eq + 1));
            } else if (a.startsWith("--") || target != null) {
                return usage(err);
            } else {
                target = a;
            }
        }
        if (target == null || outDir == null) {
            return usage(err);
        }

        Map<String, String> settings = settings(overrides);
        TeamHotspot hotspot;
        try {
            hotspot = components.hotspot(settings);
        } catch (IllegalStateException e) {
            err.println("Configurare invalida / invalid configuration: " + e.getMessage());
            return EXIT_USAGE;
        }

        // Refuzul se decide inainte de orice proces nmap, cu reteaua detectata acum.
        NetworkContext context = hotspot.currentContext();
        GuardDecision decision = ScopeGuard.check(target, context, confirm);
        if (!decision.allowed()) {
            printDecision(decision, out);
            return EXIT_DENIED;
        }
        printDecision(decision, out);
        out.println("Scanare live / live scan: " + decision.normalizedTarget()
                + " (subretea " + context.activeSubnet() + ", SSID " + context.ssid() + ")");

        NmapScanResult result;
        try {
            result = components.runner(settings).scan(target, hotspot.currentContext(), confirm);
        } catch (NmapScanException e) {
            if (e.isGuardDenial()) {
                printDecision(e.decision(), out);
                return EXIT_DENIED;
            }
            err.println("Scanare esuata / scan failed (" + e.errorCode() + "): " + e.getMessage());
            return EXIT_FAILED;
        }

        try {
            BatchAnalyzer.Result analyzed = exportCsv(result.xmlFile(), outDir);
            out.println("XML: " + result.xmlFile().toAbsolutePath());
            var discovery = result.discovery();
            if (!"disabled".equals(discovery.status())) {
                out.println("Host discovery: " + discovery.status() + ", " + discovery.hostsFound()
                        + " host(s) answered ARP, " + discovery.hostsAdded() + " added beyond the TCP/UDP passes");
            }
            discovery.warnings().forEach(w -> err.println("WARNING: " + w));
            if (analyzed.error() != null) {
                out.println("network_score: ERROR (" + analyzed.error() + ")");
            } else {
                out.println("network_score: " + analyzed.networkScore());
            }
            out.println("Wrote " + outDir.resolve("findings.csv") + " and " + outDir.resolve("scores.csv"));
            return EXIT_OK;
        } catch (IOException | RuntimeException e) {
            err.println("Export esuat / export failed: " + e.getMessage());
            return EXIT_FAILED;
        }
    }

    /** Acelasi motor si acelasi exportor ca batch-ul: XML-ul se analizeaza dintr-un director temporar. */
    private static BatchAnalyzer.Result exportCsv(Path xml, Path outDir) throws IOException {
        Path input = Files.createTempDirectory("cyberquest-live-cli-");
        try {
            Files.copy(xml, input.resolve(xml.getFileName()), StandardCopyOption.REPLACE_EXISTING);
            var results = new BatchAnalyzer().analyze(input);
            new OfficialCsvExporter().write(results, outDir);
            return results.get(0);
        } finally {
            try (Stream<Path> files = Files.walk(input)) {
                files.sorted(Comparator.reverseOrder()).forEach(p -> p.toFile().delete());
            }
        }
    }

    private static void printDecision(GuardDecision d, PrintStream out) {
        out.println((d.allowed() ? "ALLOWED " : "DENIED ") + d.code());
        out.println("RO: " + d.messageRo());
        out.println("EN: " + d.messageEn());
    }

    /** Argument, apoi proprietate de sistem, apoi variabila de mediu (CYBERQUEST_TEAM_NAME etc.). */
    static Map<String, String> settings(Map<String, String> overrides) {
        Map<String, String> s = new HashMap<>();
        for (String key : new String[] {TEAM_NAME, ALLOWLIST, NMAP_BINARY, NMAP_OUTPUT_DIR, NMAP_TCP_VERSION_LIGHT,
                LIVE_DISCOVERY}) {
            String value = overrides.get(key);
            if (value == null) {
                value = System.getProperty(key);
            }
            if (value == null) {
                value = System.getenv(key.toUpperCase(Locale.ROOT).replace('.', '_').replace('-', '_'));
            }
            if (value != null) {
                s.put(key, value);
            }
        }
        return s;
    }

    private static int usage(PrintStream err) {
        err.println("Usage: live <target> --confirm --out <directory>"
                + " [--cyberquest.nmap.binary=<path>] [--cyberquest.team-name=<name>]"
                + " [--cyberquest.scan.allowlist=<cidr,...>]");
        return EXIT_USAGE;
    }

    /** Componentele reale, cu aceleasi valori implicite ca application.properties. */
    private static final class RealComponents implements Components {
        @Override
        public TeamHotspot hotspot(Map<String, String> settings) {
            NetworkAdapter adapter = new NetworkAdapterConfig().autoNetworkAdapter();
            return new TeamHotspot(adapter,
                    settings.getOrDefault(TEAM_NAME, ScopeGuard.DEFAULT_TEAM_NAME),
                    settings.getOrDefault(ALLOWLIST, ""));
        }

        @Override
        public NmapRunner runner(Map<String, String> settings) {
            return new ProcessNmapRunner(new ProcessBuilderRunner(), new NmapXmlMerger(),
                    settings.getOrDefault(NMAP_BINARY, "nmap"), 360, 180,
                    settings.getOrDefault(NMAP_OUTPUT_DIR, "data/live-scans"),
                    !"false".equalsIgnoreCase(settings.getOrDefault(NMAP_TCP_VERSION_LIGHT, "true")),
                    !"false".equalsIgnoreCase(settings.getOrDefault(LIVE_DISCOVERY, "true")), 60);
        }
    }
}
