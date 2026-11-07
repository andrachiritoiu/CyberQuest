# Batch XML analysis

Run from `cyberquest/engine/` with Java 21. No frontend, backend, or external Java
dependencies are required. Until Maven is configured, compile using the available
Java compiler module:

```bash
mkdir -p target/classes
find src/main/java -name '*.java' > target/main-sources.txt
java -m jdk.compiler/com.sun.tools.javac.Main -source 21 -target 21 -Xlint:all -Werror -d target/classes @target/main-sources.txt
java -cp target/classes com.cyberquest.engine.CyberQuestCli /path/to/input /path/to/output
```

The input directory is scanned nonrecursively for `.xml` files, including uppercase
extensions. Each successfully parsed file is analyzed using all official rules and
scored once: `max(0, 100 - sum(all finding points))`. Unreadable or malformed XML
produces an `ERROR` score and no findings; other files continue to be processed.

The output directory is created if necessary. Existing `findings.csv` and
`scores.csv` are replaced. Outputs contain only these official columns:

```text
file,ip,port,finding_code,severity
file,network_score
```

Files are ordered by filename, findings by textual IP, numeric port (empty first),
code, severity, and protocol as a final tie-break. Filenames contain no directory
prefix. Output is UTF-8 without a BOM, with CRLF records and CSV quoting for commas,
double quotes, and line breaks. UNKNOWN_DEVICE has an empty port column.
Protocol-distinct findings remain separate even if their official CSV rows look
identical, because the required schema has no protocol column.

Exports are written to temporary files and then replace the output entries; they
do not truncate input XML through pre-existing output symlinks or hard links.
Replacement of the two CSV files is not transactional. If output writing fails,
correct the problem and rerun the whole command.

Exit codes: `0` means both exports completed, including any per-file ERROR rows;
`1` means a directory, output, or analysis failure; `2` means invalid arguments.
Diagnostics go to the console, never into extra CSV columns or rows.

Tests use locally constructed synthetic XML. Passing them does not establish
official validation compatibility without the real V1–V7 files.
