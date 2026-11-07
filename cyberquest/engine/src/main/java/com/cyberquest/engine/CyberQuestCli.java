package com.cyberquest.engine;

import com.cyberquest.engine.batch.BatchAnalyzer;
import com.cyberquest.engine.batch.OfficialCsvExporter;
import java.io.IOException;
import java.io.PrintStream;
import java.nio.file.InvalidPathException;
import java.nio.file.Path;

/** Standalone batch CLI. No frontend, backend, or live scanning is required. */
public final class CyberQuestCli {
    private CyberQuestCli() { }

    public static void main(String[] args) {
        System.exit(run(args, System.out, System.err));
    }

    /**
     * Returns 0 when exports complete (including per-file ERROR rows), 2 for
     * usage errors, and 1 for directory, output, or analysis failures.
     */
    public static int run(String[] args, PrintStream out, PrintStream err) {
        // C4: guardrail-ul offline, ca subcomanda a aceluiasi CLI (coduri: 0 permis, 2 refuzat, 1 utilizare).
        if (args.length >= 1 && "guard-check".equals(args[0])) {
            return ro.cyberquest.engine.guard.GuardCheckCommand.run(
                    java.util.Arrays.copyOfRange(args, 1, args.length), out);
        }
        if (args.length != 2) {
            err.println("Usage: CyberQuestCli <input-directory> <output-directory>");
            err.println("       CyberQuestCli guard-check <target> --subnet <cidr> --ssid <ssid> [--team <name>] [--confirm]");
            return 2;
        }
        try {
            var results = new BatchAnalyzer().analyze(Path.of(args[0]));
            new OfficialCsvExporter().write(results, Path.of(args[1]));
            for (var result : results) {
                if (result.error() != null) {
                    err.println("Parse error for " + result.file() + ": " + result.error());
                }
            }
            long errors = results.stream().filter(result -> result.error() != null).count();
            out.println("Processed " + results.size() + " XML files; " + errors + " parse errors."
                    + " Wrote findings.csv and scores.csv.");
            return 0;
        } catch (IOException | InvalidPathException | IllegalStateException | SecurityException error) {
            err.println("Batch failed: " + error.getMessage());
            return 1;
        }
    }
}
