package com.cyberquest.engine.mission;

import com.cyberquest.engine.Device;
import com.cyberquest.engine.Finding;
import com.cyberquest.engine.MostDangerous;
import com.cyberquest.engine.NmapXmlParser;
import com.cyberquest.engine.Port;
import com.cyberquest.engine.ScanResult;
import com.cyberquest.engine.analysis.NetworkScorer;
import com.cyberquest.engine.analysis.OfficialDetectionRules;
import com.cyberquest.engine.analysis.ScanEnricher;
import java.lang.reflect.RecordComponent;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;

/** ALL educational templates in this file are SYNTHETIC TEST-ONLY content. */
public final class MissionEngineTest {
    private static int passed;

    public static void main(String[] args) throws Exception {
        run("no mission without an actual input finding", MissionEngineTest::actualFindingsOnly);
        run("scan identity and complete finding evidence are preserved", MissionEngineTest::evidence);
        run("multiple findings on one port remain separate", MissionEngineTest::samePort);
        run("missing template has explicit diagnostic", MissionEngineTest::missingTemplate);
        run("missing translation has diagnostic without fallback", MissionEngineTest::missingTranslation);
        run("B6 first fix precedes a higher-severity finding elsewhere", MissionEngineTest::priority);
        run("remaining order uses severity, points, numeric IP, code, port and protocol", MissionEngineTest::ordering);
        run("quiz answers use stable IDs in Romanian and English", MissionEngineTest::answers);
        run("XP and quiz completion do not modify security score or findings", MissionEngineTest::scoreSeparation);
        run("empty and safe scans produce no missions", MissionEngineTest::empty);
        run("SSH awareness requires available approved content", MissionEngineTest::ssh);
        run("room mapping is configurable with explicit fallback", MissionEngineTest::rooms);
        run("existing templates are immutable defensive copies", MissionEngineTest::immutable);
        run("unapproved or unknown-code templates are rejected", MissionEngineTest::unapproved);
        run("missing required content and negative XP are rejected", MissionEngineTest::invalidContent);
        run("exactly three unique options with a valid answer are required", MissionEngineTest::invalidOptions);
        run("translation option IDs and answer IDs must agree", MissionEngineTest::translationIds);
        run("duplicate selected versions require explicit resolution", MissionEngineTest::versions);
        run("invalid quiz options are rejected", MissionEngineTest::invalidAnswers);
        run("answer evaluator requires matching template version and language", MissionEngineTest::staleMission);
        run("frontend mission payload has no answer key or template", MissionEngineTest::payload);
        run("mission IDs are stable across language and repeated runs", MissionEngineTest::ids);
        run("duplicate findings collapse and TCP/UDP identities remain distinct", MissionEngineTest::duplicates);
        run("conflicting duplicate identities fail explicitly", MissionEngineTest::conflicts);
        run("missing scan identity produces an availability diagnostic", MissionEngineTest::missingScanId);
        run("unsupported language is never silently substituted", MissionEngineTest::unsupportedLanguage);
        run("synthetic XML to detection, enrichment, missions and quiz", MissionEngineTest::integration);
        System.out.println("Passed " + passed + " B8 infrastructure test groups (test-only synthetic content).");
    }

    private static void actualFindingsOnly() {
        var device = new Device("192.0.2.1", "known", null, null, null,
                List.of(new Port(23, "tcp", "open", "telnet", null)), List.of());
        var result = engine("TELNET_OPEN").generate(scan(List.of(device)), "en");
        equal(List.of(), result.missions());
        equal(List.of(), result.diagnostics());
    }

    private static void evidence() {
        Finding finding = f("TELNET_OPEN", 2323, "tcp", "high", 20);
        var result = engine("TELNET_OPEN").generate(scan(List.of(device("192.0.2.1", "router", finding))), "en");
        Mission mission = only(result);
        equal("scan-test", mission.scanId());
        equal("synthetic.xml", mission.file());
        equal("192.0.2.1", mission.deviceIp());
        equal(finding, mission.finding());
        equal("Router Castle", mission.room());
        equal("test-version-1", mission.templateVersion());
        equal("TEST_ONLY_DIFFICULTY", mission.difficulty());
    }

    private static void samePort() {
        var result = engine("FTP_CLEARTEXT", "OUTDATED_SERVICE").generate(scan(List.of(device("192.0.2.1", null,
                f("FTP_CLEARTEXT", 21, "tcp", "medium", 10), f("OUTDATED_SERVICE", 21, "tcp", "high", 20)))), "en");
        equal(2, result.missions().size());
        equal(2L, result.missions().stream().map(Mission::id).distinct().count());
    }

    private static void missingTemplate() {
        var result = engine().generate(scan(List.of(device("192.0.2.1", null,
                f("TELNET_OPEN", 23, "tcp", "high", 20)))), "en");
        equal(List.of(), result.missions());
        equal(List.of(new MissionEngine.Diagnostic(MissionEngine.Reason.MISSING_TEMPLATE,
                "TELNET_OPEN", "192.0.2.1", 23, "tcp")), result.diagnostics());
    }

    private static void missingTranslation() {
        var template = template("TELNET_OPEN");
        var roOnly = copy(template, true, Map.of("ro", template.translations().get("ro")));
        var engine = new MissionEngine(new MissionCatalog(List.of(roOnly)));
        var scan = scan(List.of(device("192.0.2.1", null, f("TELNET_OPEN", 23, "tcp", "high", 20))));
        equal(1, engine.generate(scan, "ro").missions().size());
        var result = engine.generate(scan, "en");
        equal(List.of(), result.missions());
        equal(MissionEngine.Reason.MISSING_TRANSLATION, result.diagnostics().getFirst().reason());
    }

    private static void priority() {
        var scan = scan(List.of(device("192.0.2.2", null, f("TELNET_OPEN", 23, "tcp", "high", 20)),
                device("192.0.2.10", null, f("FTP_CLEARTEXT", 21, "tcp", "medium", 10),
                        f("MQTT_EXPOSED", 1883, "tcp", "medium", 10), f("SNMP_EXPOSED", 161, "udp", "medium", 10))));
        // Ignore a stale caller-supplied summary; use actual B6 findings.
        var stale = new ScanResult(scan.scanId(), scan.file(), null, null, 50, scan.devices(), new MostDangerous("wrong", "wrong"));
        var result = engine("TELNET_OPEN", "FTP_CLEARTEXT", "MQTT_EXPOSED", "SNMP_EXPOSED").generate(stale, "en");
        equal("192.0.2.10", result.missions().getFirst().deviceIp());
        equal("FTP_CLEARTEXT", result.missions().getFirst().finding().code());
        equal("TELNET_OPEN", result.missions().get(1).finding().code());
    }

    private static void ordering() {
        var scan = scan(List.of(device("192.0.2.1", null, f("TELNET_OPEN", 1, "tcp", "high", 20),
                f("TELNET_OPEN", 2, "tcp", "high", 20), f("TELNET_OPEN", 3, "tcp", "high", 20)),
                device("192.0.2.10", null, f("FTP_CLEARTEXT", 21, "tcp", "medium", 10)),
                device("192.0.2.2", null, f("FTP_CLEARTEXT", 21, "udp", "medium", 10),
                        f("FTP_CLEARTEXT", 21, "tcp", "medium", 10), f("FTP_CLEARTEXT", 9, "tcp", "medium", 10),
                        f("MQTT_EXPOSED", 1, "tcp", "medium", 10))));
        var engine = engine("TELNET_OPEN", "FTP_CLEARTEXT", "MQTT_EXPOSED");
        var missions = engine.generate(scan, "en").missions();
        equal(List.of("192.0.2.1", "192.0.2.1", "192.0.2.1", "192.0.2.2", "192.0.2.2", "192.0.2.2",
                "192.0.2.2", "192.0.2.10"), missions.stream().map(Mission::deviceIp).toList());
        equal(List.of(9, 21, 21), missions.subList(3, 6).stream().map(m -> m.finding().port()).toList());
        equal(List.of("tcp", "udp"), missions.subList(4, 6).stream().map(m -> m.finding().protocol()).toList());
        var reversed = new ScanResult(scan.scanId(), scan.file(), null, null, scan.networkScore(), scan.devices().reversed(), null);
        equal(engine.generate(scan, "en"), engine.generate(reversed, "en"));
    }

    private static void answers() {
        var catalog = new MissionCatalog(List.of(template("TELNET_OPEN")));
        var engine = new MissionEngine(catalog);
        var evaluator = new MissionEvaluator(catalog);
        var scan = scan(List.of(device("192.0.2.1", null, f("TELNET_OPEN", 23, "tcp", "high", 20))));
        for (String language : List.of("ro", "en")) {
            var mission = only(engine.generate(scan, language));
            equal(new MissionEvaluator.Evaluation(true, "TEST_ONLY " + language + " correct feedback"), evaluator.evaluate(mission, "option-b"));
            equal(new MissionEvaluator.Evaluation(false, "TEST_ONLY " + language + " incorrect feedback"), evaluator.evaluate(mission, "option-a"));
        }
    }

    private static void scoreSeparation() {
        var catalog = new MissionCatalog(List.of(template("TELNET_OPEN")));
        var scan = scan(List.of(device("192.0.2.1", null, f("TELNET_OPEN", 23, "tcp", "high", 20))));
        var mission = only(new MissionEngine(catalog).generate(scan, "en"));
        equal(123, mission.xp()); // Explicit synthetic test XP, never a production default.
        var evaluator = new MissionEvaluator(catalog);
        equal(evaluator.evaluate(mission, "option-b"), evaluator.evaluate(mission, "option-b"));
        equal(80, scan.networkScore());
        equal(80, NetworkScorer.score(scan.devices()));
        equal(1, scan.devices().getFirst().findings().size());
    }

    private static void empty() {
        equal(new MissionEngine.Generation(List.of(), List.of()), engine().generate(scan(List.of()), "en"));
        equal(List.of(), engine("TELNET_OPEN").generate(scan(List.of(device("192.0.2.1", null))), "en").missions());
    }

    private static void ssh() {
        var scan = scan(List.of(device("192.0.2.1", "computer", f("SSH_OPEN", 22, "tcp", "info", 0))));
        equal(0, engine().generate(scan, "en").missions().size());
        equal(1, engine("SSH_OPEN").generate(scan, "en").missions().size());
        equal(100, scan.networkScore());
    }

    private static void rooms() {
        for (String type : new String[] {"router", "computer", "printer", "camera", "phone", "unknown", null, "custom"}) {
            var mission = only(engine("TELNET_OPEN").generate(scan(List.of(device("192.0.2.1", type,
                    f("TELNET_OPEN", 23, "tcp", "high", 20)))), "en"));
            equal("router".equals(type) ? "Router Castle" : "computer".equals(type) ? "Laptop Lab" : "Smart Home Island", mission.room());
        }
        var engine = new MissionEngine(new MissionCatalog(List.of(template("TELNET_OPEN"))), Map.of("unknown", "TEST_ONLY_ROOM"));
        equal("TEST_ONLY_ROOM", only(engine.generate(scan(List.of(device("ip", null, f("TELNET_OPEN", 23, "tcp", "high", 20)))), "en")).room());
        rejects(() -> new MissionEngine(new MissionCatalog(List.of()), Map.of()));
    }

    private static void immutable() {
        var translations = new java.util.HashMap<>(template("TELNET_OPEN").translations());
        var template = new MissionTemplate("TELNET_OPEN", "v", "test", 0, true, translations);
        translations.clear();
        equal(2, template.translations().size());
        var options = new ArrayList<>(translation("en").lesson().options());
        var steps = new ArrayList<>(List.of("TEST_ONLY_STEP"));
        var lesson = new Mission.Lesson("test", "test", steps, "test", options);
        options.clear(); steps.clear();
        equal(3, lesson.options().size()); equal(1, lesson.steps().size());
        try { template.translations().clear(); throw new AssertionError("Expected immutable map"); }
        catch (UnsupportedOperationException expected) { /* expected */ }
    }

    private static void unapproved() {
        var template = template("TELNET_OPEN");
        rejects(() -> new MissionCatalog(List.of(copy(template, false, template.translations()))));
        rejects(() -> new MissionCatalog(List.of(template("NOT_OFFICIAL"))));
    }

    private static void invalidContent() {
        for (var template : List.of(
                new MissionTemplate("TELNET_OPEN", "", "test", 1, true, Map.of("en", translation("en"))),
                new MissionTemplate("TELNET_OPEN", "v", "", 1, true, Map.of("en", translation("en"))),
                new MissionTemplate("TELNET_OPEN", "v", "test", -1, true, Map.of("en", translation("en"))),
                new MissionTemplate("TELNET_OPEN", "v", "test", 1, true, Map.of()),
                new MissionTemplate("TELNET_OPEN", "v", "test", 1, true, Map.of("fr", translation("en"))))) {
            rejects(() -> new MissionCatalog(List.of(template)));
        }
    }

    private static void invalidOptions() {
        var original = translation("en");
        for (var options : List.of(original.lesson().options().subList(0, 2),
                List.of(new Mission.Option("same", "test"), new Mission.Option("same", "test"), new Mission.Option("other", "test")))) {
            var lesson = new Mission.Lesson("test", "test", List.of("test"), "test", options);
            var bad = new MissionTemplate.Translation(lesson, "option-b", "test", "test");
            rejects(() -> catalogTranslation(bad));
        }
        rejects(() -> catalogTranslation(new MissionTemplate.Translation(original.lesson(), "missing", "test", "test")));
        rejects(() -> catalogTranslation(new MissionTemplate.Translation(original.lesson(), "option-b", "", "test")));
    }

    private static void translationIds() {
        var en = translation("en");
        var wrongAnswer = new MissionTemplate.Translation(en.lesson(), "option-a", "test", "test");
        rejects(() -> new MissionCatalog(List.of(copy(template("TELNET_OPEN"), true, Map.of("en", en, "ro", wrongAnswer)))));
        var lesson = new Mission.Lesson("test", "test", List.of("test"), "test", List.of(
                new Mission.Option("different", "test"), new Mission.Option("option-b", "test"), new Mission.Option("option-c", "test")));
        var wrongIds = new MissionTemplate.Translation(lesson, "option-b", "test", "test");
        rejects(() -> new MissionCatalog(List.of(copy(template("TELNET_OPEN"), true, Map.of("en", en, "ro", wrongIds)))));
    }

    private static void versions() {
        var first = template("TELNET_OPEN");
        var second = new MissionTemplate(first.findingCode(), "other-version", first.difficulty(), first.xp(), true, first.translations());
        rejects(() -> new MissionCatalog(List.of(first, second)));
    }

    private static void invalidAnswers() {
        var catalog = new MissionCatalog(List.of(template("TELNET_OPEN")));
        var mission = only(new MissionEngine(catalog).generate(scan(List.of(device("ip", null, f("TELNET_OPEN", 23, "tcp", "high", 20)))), "en"));
        var evaluator = new MissionEvaluator(catalog);
        rejects(() -> evaluator.evaluate(mission, "not-an-option"));
        rejects(() -> evaluator.evaluate(mission, null));
    }

    private static void staleMission() {
        var mission = only(engine("TELNET_OPEN").generate(scan(List.of(device("ip", null, f("TELNET_OPEN", 23, "tcp", "high", 20)))), "en"));
        rejects(() -> new MissionEvaluator(new MissionCatalog(List.of())).evaluate(mission, "option-b"));
        var template = template("TELNET_OPEN");
        var updated = new MissionTemplate(template.findingCode(), "new-version", template.difficulty(), template.xp(), true, template.translations());
        rejects(() -> new MissionEvaluator(new MissionCatalog(List.of(updated))).evaluate(mission, "option-b"));
        var roOnly = copy(template, true, Map.of("ro", translation("ro")));
        rejects(() -> new MissionEvaluator(new MissionCatalog(List.of(roOnly))).evaluate(mission, "option-b"));
    }

    private static void payload() {
        for (Class<?> type : List.of(Mission.class, Mission.Lesson.class, Mission.Option.class)) {
            for (RecordComponent component : type.getRecordComponents()) {
                require(!component.getName().toLowerCase().contains("correct"));
                require(component.getType() != MissionTemplate.class && component.getType() != MissionTemplate.Translation.class);
            }
        }
        equal(Set.of("id", "text"), Arrays.stream(Mission.Option.class.getRecordComponents())
                .map(RecordComponent::getName).collect(java.util.stream.Collectors.toSet()));
    }

    private static void ids() {
        var engine = engine("TELNET_OPEN");
        var source = scan(List.of(device("2001:db8::1", null, f("TELNET_OPEN", 23, "tcp", "high", 20))));
        var en = engine.generate(source, "en");
        equal(en, engine.generate(source, "en"));
        equal(only(en).id(), only(engine.generate(source, "ro")).id());
        var otherScan = new ScanResult("different-id", source.file(), null, null, source.networkScore(), source.devices(), null);
        require(!only(en).id().equals(only(engine.generate(otherScan, "en")).id()));
    }

    private static void duplicates() {
        Finding tcp = f("TELNET_OPEN", 23, "tcp", "high", 20);
        Finding udp = f("TELNET_OPEN", 23, "udp", "high", 20);
        var device = device("ip", null, tcp, tcp, udp);
        var result = engine("TELNET_OPEN").generate(scan(List.of(device, device)), "en");
        equal(2, result.missions().size());
        equal(2L, result.missions().stream().map(Mission::id).distinct().count());
    }

    private static void conflicts() {
        Finding finding = f("TELNET_OPEN", 23, "tcp", "high", 20);
        Finding conflicting = new Finding(finding.code(), finding.port(), finding.protocol(), finding.severity(), finding.points(), "other-id", "other-evidence");
        rejects(() -> engine("TELNET_OPEN").generate(scan(List.of(device("ip", null, finding, conflicting))), "en"));
        rejects(() -> engine("TELNET_OPEN").generate(scan(List.of(device("ip", "router", finding), device("ip", "computer", finding))), "en"));
    }

    private static void missingScanId() {
        var scan = new ScanResult(null, "synthetic.xml", null, null, 100, List.of(), null);
        equal(MissionEngine.Reason.MISSING_SCAN_ID, engine().generate(scan, "en").diagnostics().getFirst().reason());
    }

    private static void unsupportedLanguage() {
        rejects(() -> engine().generate(scan(List.of()), "fr"));
        rejects(() -> engine().generate(scan(List.of()), null));
    }

    private static void integration() throws Exception {
        Files.createDirectories(Path.of("target"));
        Path input = Files.createTempFile(Path.of("target"), "synthetic-b8-", ".xml");
        try {
            Files.writeString(input, """
                    <!DOCTYPE nmaprun><nmaprun><host><address addrtype="ipv4" addr="192.0.2.1"/>
                    <hostnames><hostname name="router"/></hostnames><ports>
                    <port protocol="tcp" portid="2323"><state state="open"/><service name="telnet"/></port>
                    <port protocol="tcp" portid="22"><state state="open"/><service name="ssh"/></port>
                    <port protocol="tcp" portid="21"><state state="closed"/><service name="ftp"/></port>
                    </ports></host></nmaprun>
                    """);
            var detector = OfficialDetectionRules.engine();
            var devices = new NmapXmlParser().parse(input).stream().map(detector::analyze).toList();
            var scan = new ScanEnricher().enrich(scan(devices));
            var catalog = new MissionCatalog(List.of(template("TELNET_OPEN"), template("SSH_OPEN"), template("FTP_CLEARTEXT")));
            var missions = new MissionEngine(catalog).generate(scan, "ro");
            equal(List.of("TELNET_OPEN", "SSH_OPEN"), missions.missions().stream().map(m -> m.finding().code()).toList());
            equal("Router Castle", missions.missions().getFirst().room());
            require(new MissionEvaluator(catalog).evaluate(missions.missions().getFirst(), "option-b").learningCompleted());
            equal(80, scan.networkScore());
            equal(2, scan.devices().getFirst().findings().size());
        } finally {
            Files.deleteIfExists(input);
        }
    }

    // Every value below is SYNTHETIC TEST-ONLY and is never shipped as content.
    private static MissionTemplate template(String code) {
        return new MissionTemplate(code, "test-version-1", "TEST_ONLY_DIFFICULTY", 123, true,
                Map.of("ro", translation("ro"), "en", translation("en")));
    }

    private static MissionTemplate.Translation translation(String language) {
        var lesson = new Mission.Lesson("TEST_ONLY " + language + " title", "TEST_ONLY explanation",
                List.of("TEST_ONLY step"), "TEST_ONLY " + language + " question", List.of(
                new Mission.Option("option-a", "TEST_ONLY " + language + " A"),
                new Mission.Option("option-b", "TEST_ONLY " + language + " B"),
                new Mission.Option("option-c", "TEST_ONLY " + language + " C")));
        return new MissionTemplate.Translation(lesson, "option-b", "TEST_ONLY " + language + " correct feedback",
                "TEST_ONLY " + language + " incorrect feedback");
    }

    private static MissionTemplate copy(MissionTemplate template, boolean approved, Map<String, MissionTemplate.Translation> translations) {
        return new MissionTemplate(template.findingCode(), template.version(), template.difficulty(), template.xp(), approved, translations);
    }

    private static void catalogTranslation(MissionTemplate.Translation translation) {
        new MissionCatalog(List.of(copy(template("TELNET_OPEN"), true, Map.of("en", translation))));
    }

    private static MissionEngine engine(String... codes) {
        return new MissionEngine(new MissionCatalog(Arrays.stream(codes).map(MissionEngineTest::template).toList()));
    }

    private static Finding f(String code, Integer port, String protocol, String severity, int points) {
        return new Finding(code, port, protocol, severity, points, "TEST_ONLY_EVIDENCE_ID", "TEST_ONLY factual evidence");
    }

    private static Device device(String ip, String type, Finding... findings) {
        return new Device(ip, "TEST_ONLY_HOST", null, null, type, List.of(), List.of(findings));
    }

    private static ScanResult scan(List<Device> devices) {
        return new ScanResult("scan-test", "synthetic.xml", null, null, NetworkScorer.score(devices), devices, null);
    }

    private static Mission only(MissionEngine.Generation generation) {
        equal(1, generation.missions().size());
        return generation.missions().getFirst();
    }

    private static void rejects(Runnable action) {
        try { action.run(); }
        catch (IllegalArgumentException expected) { return; }
        throw new AssertionError("Expected explicit validation error");
    }

    private static void require(boolean condition) {
        if (!condition) { throw new AssertionError("Condition not satisfied"); }
    }

    private static void equal(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) { throw new AssertionError("Expected " + expected + ", got " + actual); }
    }

    private static void run(String name, Test test) throws Exception {
        test.run(); passed++; System.out.println("PASS: " + name);
    }

    @FunctionalInterface
    private interface Test { void run() throws Exception; }
}
