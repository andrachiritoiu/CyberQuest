package com.cyberquest.engine.batch;

import com.cyberquest.engine.Device;
import com.cyberquest.engine.NmapParseException;
import com.cyberquest.engine.NmapXmlParser;
import com.cyberquest.engine.MostDangerous;
import com.cyberquest.engine.analysis.DeviceClassifier;
import com.cyberquest.engine.analysis.RiskPrioritizer;
import com.cyberquest.engine.analysis.NetworkScorer;
import com.cyberquest.engine.analysis.OfficialDetectionRules;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Optional;

/** Nonrecursive directory analysis, independent of web frameworks and CSV output. */
public final class BatchAnalyzer {
    /**
     * A local batch outcome; shared ScanResult status/API conventions are unchanged.
     * On parse failure score is null, devices are empty, and error is non-null.
     */
    public record Result(String file, List<Device> devices, Integer networkScore, String error) {
        public Result {
            devices = List.copyOf(devices);
            if (file == null || (error == null) != (networkScore != null)
                    || error != null && !devices.isEmpty()) {
                throw new IllegalArgumentException("Inconsistent batch result.");
            }
        }

        /** Derived B6 summary; no record components or CSV fields are added. */
        public Optional<MostDangerous> mostDangerous() {
            return new RiskPrioritizer().select(devices);
        }
    }

    /**
     * Processes .xml files (case-insensitive extension) in filename order.
     * Subdirectories are skipped. Unreadable XML entries, including broken file
     * symlinks, produce ERROR outcomes without stopping subsequent files.
     * Directory access failures are fatal IOExceptions, not per-file scores.
     */
    public List<Result> analyze(Path inputDirectory) throws IOException {
        if (!Files.isDirectory(inputDirectory)) {
            throw new IOException("Input path is not a directory: " + inputDirectory);
        }
        List<Path> inputs;
        try (var entries = Files.list(inputDirectory)) {
            inputs = entries.filter(path -> path.getFileName().toString().toLowerCase(Locale.ROOT).endsWith(".xml"))
                    .filter(path -> !Files.isDirectory(path))
                    .sorted(Comparator.comparing(path -> path.getFileName().toString())).toList();
        }
        var parser = new NmapXmlParser();
        var engine = OfficialDetectionRules.engine();
        var classifier = new DeviceClassifier();
        List<Result> results = new ArrayList<>();
        for (Path input : inputs) {
            String filename = input.getFileName().toString();
            try {
                var devices = parser.parse(input).stream().map(engine::analyze).map(classifier::classify).toList();
                results.add(new Result(filename, devices, NetworkScorer.score(devices), null));
            } catch (NmapParseException error) {
                results.add(new Result(filename, List.of(), null, error.getMessage()));
            }
        }
        return List.copyOf(results);
    }
}
