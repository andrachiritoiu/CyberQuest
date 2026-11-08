package ro.cyberquest.app;

import com.cyberquest.engine.CyberQuestCli;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import ro.cyberquest.app.cli.LiveScanCli;

import java.util.Arrays;

@SpringBootApplication
public class CyberQuestApp {

    /**
     * Fara subcomanda porneste aplicatia web (argumentele {@code --cheie=valoare} merg la Spring).
     * Subcomenzi CLI (FR-15), fara UI si fara Spring:
     * <ul>
     *   <li>{@code analyze <director-xml> <director-iesire>}: findings.csv + scores.csv, offline;</li>
     *   <li>{@code guard-check <tinta> --subnet .. --ssid .. [--confirm]}: guardrail-ul offline;</li>
     *   <li>{@code live <tinta> --confirm --out <director>}: scanare live prin ScopeGuard, apoi aceleasi CSV-uri.</li>
     * </ul>
     */
    public static void main(String[] args) {
        if (args.length > 0) {
            String[] rest = Arrays.copyOfRange(args, 1, args.length);
            switch (args[0]) {
                case "analyze" -> System.exit(CyberQuestCli.run(rest, System.out, System.err));
                case "guard-check" -> System.exit(CyberQuestCli.run(args, System.out, System.err));
                case "live" -> System.exit(new LiveScanCli().run(rest, System.out, System.err));
                default -> { }
            }
        }
        SpringApplication.run(CyberQuestApp.class, args);
    }
}
