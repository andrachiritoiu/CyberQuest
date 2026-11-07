# B9 engine verification and backend handoff

## Acceptance scope

Local verification uses Java 21.0.11 and synthetic test inputs. The official
Participant Brief pages 8–13 define the finding catalog, scores, output columns,
broken-file continuation, safe XML parsing and determinism. The CyberQuest plan
pages 8–9 describe the intended backend API/JSON; pages 15 and 26 define B9 as
running the real Test Set on the frozen version, checking results across laptops,
and submitting outputs. This local handoff is not completion of that submission.
No secret Test Set, official XML, upload, tag, commit or push was performed.

## Reproduce compilation and all tests

From the repository root:

```bash
bash cyberquest/engine/verify.sh
```

The script changes to the engine directory, compiles ALL current main and test
sources into a fresh ignored target directory, and runs all seven main-method test
runners. Any compilation warning or failing test stops the script. It writes the
successful classpath to target/verification-classpath.txt after all suites complete.
No stale compiled classes participate in this verification.

Requirements: Bash, find, sort, mktemp and Java 21 with the jdk.compiler module.
No Maven, Spring, JUnit or external Java library is needed for this local path.
This environment lacks the javac launcher and ct.sym release data, so compilation
uses the installed Java 21 APIs with `-source 21 -target 21 -Xlint:all -Werror`.
On a complete JDK 21, the equivalent compilation command can use
`javac --release 21 -Xlint:all -Werror` instead of the compiler-module invocation.

For an individual suite or CLI run, from cyberquest/engine:

```bash
IFS= read -r engine_classes < target/verification-classpath.txt
java -cp "$engine_classes" com.cyberquest.engine.mission.MissionEngineTest
java -cp "$engine_classes" com.cyberquest.engine.CyberQuestCli /path/to/xml-directory /path/to/reports
```

The classpath is relative to the engine directory. Verification artifacts remain
under ignored target/. The FIFO test explicitly skips without /usr/bin/mkfifo;
symlink/hard-link tests require filesystem support and permissions. No groups were
skipped here. Existing tests are not Maven/JUnit-discovered tests.

## Recorded results

| Suite | Passed groups |
|---|---:|
| NmapXmlParserTest | 30 |
| DetectionEngineTest | 14 |
| OfficialDetectionRulesTest | 28 |
| BatchAnalysisTest | 18 |
| B6AnalysisTest | 30 |
| B7RobustnessTest | 23 |
| MissionEngineTest | 27 |
| Total | 170 |

All Java sources compiled with all lint warnings enabled and treated as errors.
The local run log is target/b9-verification.log. Additional compiled handoff and
standalone CLI smoke checks use synthetic inputs under target/b9-handoff/; these
are separate smoke checks and are not counted as extra test groups.

## Direct Java integration

No process invocation is necessary. Existing public APIs are sufficient. Do not
call CyberQuestCli.main from a backend: it calls System.exit. These are the public
entry points:

| API | Result / responsibility |
|---|---|
| NmapXmlParser.parse(Path) | Immutable parsed devices; throws checked NmapParseException |
| OfficialDetectionRules.engine().analyze(Device) | Replaces findings using all 15 registered rules |
| NetworkScorer.score(List<Device>) | Exact official score, once for the analyzed file |
| ScanEnricher.enrich(ScanResult) | Adds classification and priority; preserves supplied metadata/score |
| BatchAnalyzer.analyze(Path) | Per-file results, including parse errors; classified devices |
| BatchAnalyzer.Result.mostDangerous() | Derived Optional summary without adding CSV columns |
| OfficialCsvExporter.write(results, outputDirectory) | Official CSV exports |
| MissionEngine.generate(scan, language) | Missions and content diagnostics from trusted findings |
| MissionEvaluator.evaluate(trustedMission, optionId) | Learning completion and reviewed feedback only |

The following compilable orchestration example is guidance for Person C, not an
added engine service or a newly approved HTTP contract. All metadata/status values
are supplied by the caller, not guessed by the engine:

```java
import com.cyberquest.engine.NmapParseException;
import com.cyberquest.engine.NmapXmlParser;
import com.cyberquest.engine.ScanResult;
import com.cyberquest.engine.analysis.NetworkScorer;
import com.cyberquest.engine.analysis.OfficialDetectionRules;
import com.cyberquest.engine.analysis.ScanEnricher;
import java.nio.file.Path;

public final class EngineCalls {
    public static ScanResult analyze(Path xml, String scanId, String network,
                                     String callerStatus) throws NmapParseException {
        var detector = OfficialDetectionRules.engine();
        var devices = new NmapXmlParser().parse(xml).stream()
                .map(detector::analyze).toList();
        var scan = new ScanResult(scanId, xml.getFileName().toString(), network,
                callerStatus, NetworkScorer.score(devices), devices, null);
        return new ScanEnricher().enrich(scan);
    }
}
```

Person C must catch NmapParseException and map it to the agreed upload/API error
response. It is not a valid empty scan and must not get a success score of 100.
Rule conflicts raise IllegalStateException, separately from parse failures. A
directory-level IOException or export failure is fatal. The batch CLI returns 0
after successful exports even with per-file ERROR scores, 1 for fatal failures,
and 2 for usage errors.

Mission use requires a trusted reviewed MissionCatalog supplied by C/E. Generate
from persisted analyzed results with a stable scanId. Send Mission and diagnostics
to the client; never serialize MissionTemplate/Translation or accept client-built
mission/catalog objects as trusted. Persist progress, identity, XP-award receipts
and before/after verification in the backend. Learning completion does not resolve
a finding or change the score. No live scan or public-address access is performed
by the offline engine; network authorization belongs to C/A's scanning layer.

## Rule, score, and CSV audit

| Codes | Severity | Points per finding |
|---|---|---:|
| TELNET_OPEN, RDP_EXPOSED, VNC_EXPOSED, DB_EXPOSED, CAMERA_STREAM_EXPOSED, OUTDATED_SERVICE | high | 20 |
| FTP_CLEARTEXT, HTTP_ADMIN_CLEARTEXT, SMB_EXPOSED, MQTT_EXPOSED, UPNP_EXPOSED, SNMP_EXPOSED | medium | 10 |
| PRINTER_RAW_EXPOSED, UNKNOWN_DEVICE | low | 5 |
| SSH_OPEN | info | 0 |

All port rules require state exactly open. Service names, rather than port numbers,
drive matching. UDP restrictions, HTTP title/tunnel checks, approved SMB preference,
unknown-device conditions, the five-product outdated list and same-port multiple
findings have local coverage. Version parsing/vendor-suffix policies remain as
implemented; broad compatibility with unknown banners or ambiguous version ranges
has not been certified. No detection semantics were changed during B9.

Score is exactly `max(0, 100 - sum(points of all findings across devices))`.
The accumulator is long; there is no weighting, per-device clamping or XP effect.

The official CSV headers are exactly:

```text
file,ip,port,finding_code,severity
file,network_score
```

CSV uses lowercase severities, filenames without directory prefixes, blank device-
level ports, ERROR for unreadable/invalid XML, UTF-8 without BOM, CRLF records and
RFC-style quoting. Ordering is filename, textual IP, numeric port, code, severity,
protocol. B6 numeric IP ranking is a separate policy. Distinct protocols may yield
identical visible CSV rows because protocol is absent from the official schema.
Output replacement is protected against truncating input links but is not a
two-file transaction. Review these established B4 policies with C/A for submission;
older plan suggestions of numeric CSV IP order/LF or cross-protocol deduplication
are not silently applied here.

## Acceptance checklist

VERIFIED means the current implementation was inspected and exercised locally;
it does not mean verified against the official answer key.

| State | Item | Evidence / remaining action |
|---|---|---|
| VERIFIED | Java 21 compilation and all 170 groups | Fresh build, -Xlint:all -Werror; zero skips here |
| VERIFIED | 15 codes, severity/point mapping, exact scoring | Catalog inspection and individual rule/batch suites |
| VERIFIED | Exact CSV schemas, escaping, ERROR continuation | Batch suite and standalone CLI smoke check |
| VERIFIED | XML protection and bounded input | Bare DOCTYPE accepted; external DTDs/internal subsets/XXE rejected; 10 MiB boundary tested; nonregular inputs rejected |
| VERIFIED | Determinism and defensive copying | Repeated exports, locale checks, immutable records/lists/maps, copied rule list and content collections |
| VERIFIED | Classification and priority | Approved B6 tests, DNS-free numeric IP comparison, safe/SSH-only empty summary |
| VERIFIED | Mission infrastructure | Synthetic content only, actual finding linkage, missing-content diagnostics, server-side keys, score/XP separation |
| VERIFIED | Direct calls without CLI | Compiled EngineCalls smoke example and existing integration tests |
| NOT VERIFIED | V1–V7: 24 exact finding rows and all expected scores | Real XML and expected CSV files are absent; no fabricated replacements |
| NOT VERIFIED | Before/after V6 resolves exactly three findings | Real files absent; history matching is Person C's responsibility |
| NOT VERIFIED | Real lab/banner compatibility | lab/ contains only .gitkeep |
| NOT VERIFIED | Performance target on demo hardware | Large synthetic tests are not general under-30-second certification |
| NOT VERIFIED | Cross-laptop byte-identical outputs and UI rendering | Requires same frozen artifact on A/C/D's actual systems |
| NOT VERIFIED | Test Set submission/freeze/jury re-run | No secret Test Set or upload performed |
| BLOCKED | Maven dependency/module handoff | Parent POM and wrappers empty, engine POM absent; A must configure build and test execution |
| BLOCKED | Backend wire format and trace contract | C/B/D must resolve mismatches listed below; API docs currently empty |
| BLOCKED | Production missions and RO/EN explanations | E's content JSON files empty; C/E loading/version/API contract pending |
| BLOCKED | Identity, progress and remediation integration | C must define trusted identities, duplicate-host behavior and before/after coverage checks |

## Decisions required from Person C and the team

No new adapter or shared record change was made. A combined facade is optional;
the documented public APIs work today. Any facade returning new statuses, metadata
or JSON requires agreement first. Blocking wire-format differences are:

- Plan scan_id is numeric; the Java ScanResult.scanId is String.
- Plan evidence is an object; Finding.evidence is String. Do not pretend that string
  is serialized JSON. An explicit DTO/mapper or approved contract revision is needed.
- Plan uses snake_case; Java component names are camelCase. Serialization and
  null handling (including Optional batch summaries) are not configured here.
- Port has the approved four extra nullable metadata fields. A five-argument
  constructor preserves Java callers, but wire schema acceptance needs confirmation.
- Scan status values remain caller-supplied strings; no success/error enum is agreed.
- Current evidenceId is a deterministic logical finding identifier, not an XML
  filename/line/XPath locator. Plan Scan Trace cannot claim source-line navigation
  from it. Real provenance would need an approved parser/API extension.
- Duplicate host elements can count twice in scores. Conflicting per-key evidence
  is an explicit analysis error. Mission generation rejects ambiguous duplicate IPs.
  Do not silently merge/reinterpret these cases in the backend.
- Failed scans must remain distinct from valid empty scans. A missing device or
  failed/incomparable rescan is not proof of remediation.

Persons C/D should approve wire mappings and error envelopes. Person E must supply
reviewed translations, steps, questions, answers, feedback, difficulty/XP and version
policy. A must supply the Maven build and real captures. The organizer/team must
provide the real validation/test data before claiming official acceptance.
