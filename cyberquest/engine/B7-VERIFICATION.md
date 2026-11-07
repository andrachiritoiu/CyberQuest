# B7 robustness verification

All data in the new tests is synthetic. No official XML fixtures or expected
validation results were created or changed. The Participant Brief (pages 8–13)
requires exact findings and scoring, controlled failures, safe XML parsing, size
limits and deterministic outputs. The final CyberQuest plan (page 15, B7) adds
missing XML fields, IPv6, TCP/UDP separation, filtered and nonstandard ports.
The approved conversation policies and B6-POLICIES.md remain unchanged.

## Confirmed defect and fix

An XML-named POSIX FIFO blocked the old batch analyzer while opening the input.
A separate JVM reproduction timed out after two seconds. NmapXmlParser now checks
that its input is a regular file before opening it. Named pipes, directories and
device files produce a controlled NmapParseException. Symlinks to regular XML files
remain supported. Batch processing records ERROR and continues.

The FIFO regression runs the actual CLI in a separate JVM with a ten-second timeout
and verifies ERROR for the pipe followed by a valid score for another file. It passed
on this POSIX environment; on systems without /usr/bin/mkfifo it explicitly skips.
This check is not a guarantee against concurrent filesystem path replacement.

## Coverage

| Requested edge cases | Coverage |
|---|---|
| Empty scans, no open ports, absent IP/hostname | New end-to-end tests plus existing parser tests |
| Missing/blank service and structured metadata | New tests plus existing Port/parser regressions |
| Duplicate ports | Exact repeats deduplicate; conflicting evidence still errors explicitly |
| Duplicate hosts | Tests characterize existing one-entry-per-host behavior, without merging |
| Equal risk, IPv4/IPv6 and deterministic ties | New parsed-XML tests plus B6 comparator tests |
| Malformed/truncated/non-XML input and invalid UTF-8 | Controlled-error tests |
| XXE, external DTD and internal subsets | New title-attribute tests plus existing security tests |
| Size limit | Valid XML exactly at 10 MiB accepted; one byte larger rejected |
| HTTP titles, HTTPS and nonstandard ports | New parser-to-rule tests plus existing rule tests |
| Multiple vulnerabilities on a port | Both findings retained, exported and scored |
| Large finding sets and zero clamping | 20,000 actual rule findings parsed, analyzed and exported |
| Arithmetic overflow | Artificial arithmetic-only input verifies a sum above Integer.MAX_VALUE |
| Empty/mixed-file batches | Existing empty-directory test; new mixed good/broken/oversized/empty batch |
| Repeatability | Existing suites plus repeated mixed-batch exports and Turkish/US locale comparison |
| CSV escaping | Commas, quotes, CR, LF and Unicode checked separately and in existing filename tests |
| Classification conflicts and safe devices | New end-to-end tests plus existing B6 tests |
| Nonregular inputs and ordinary file symlinks | New FIFO subprocess, directory and symlink tests |

## Results

Java 21 compilation passed using the installed compiler module with
`-source 21 -target 21 -Xlint:all -Werror`.

| Executed suite | Passed test groups |
|---|---:|
| NmapXmlParserTest | 30 |
| DetectionEngineTest | 14 |
| OfficialDetectionRulesTest | 28 |
| BatchAnalysisTest | 18 |
| B6AnalysisTest | 30 |
| B7RobustnessTest | 23 |
| Total | 143 |

There were no skipped groups in this environment. These are main-method test
runners, not automatically discovered Maven/JUnit tests. Compile as documented in
CLI.md, including all test sources, then run the suites from the engine directory.
The new suite's command is:

```bash
java -cp target/manual-test-classes com.cyberquest.engine.B7RobustnessTest
```

## Deliberately unchanged limitations

- Duplicate host elements remain separate devices and can count their findings
  twice. Cross-host consolidation needs an approved policy; it was not added.
- Conflicting findings with the same provisional key still raise the B3 explicit
  error. This is an analysis failure, not a malformed-XML ERROR outcome; batch
  continuation for analysis failures would require a separate policy decision.
- Scans without addressed hosts yield no devices, no findings and score 100 under
  the existing parser contract. Missing-IP hosts are not fabricated.
- CSV keeps textual IP order and CRLF records as implemented in B4; B6 numeric IP
  ordering applies to risk ranking. Older planning-document suggestions do not
  override those established policies in this robustness pass.
- No official validation files or real lab scans are present in the repository.
  Local synthetic success does not establish official validation compatibility.
- No cross-platform or general performance certification is claimed. Existing
  symlink tests and the FIFO test have filesystem/platform prerequisites.
- Shared records, all 15 detection rules, the score formula and CSV schemas are
  unchanged. No frontend, backend, or root Maven changes were made.
