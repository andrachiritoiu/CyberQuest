# Batch XML analysis

Run from `cyberquest/` with Java 21. No frontend, backend, or external Java
dependencies are required. Build with the Maven Wrapper, then run the CLI:

```bash
# Linux / macOS
./mvnw -q -pl engine -DskipTests package
java -Dfile.encoding=UTF-8 -cp engine/target/classes com.cyberquest.engine.CyberQuestCli /path/to/input /path/to/output

# Windows (PowerShell)
.\mvnw.cmd -q -pl engine -DskipTests package
java "-Dfile.encoding=UTF-8" -cp engine\target\classes com.cyberquest.engine.CyberQuestCli C:\path\to\input C:\path\to\output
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

Files are ordered by filename, findings by numeric IP (`IpOrder`: 192.0.2.2 before
192.0.2.10), numeric port (empty first), code, severity, and protocol as a final
tie-break. Filenames contain no directory prefix. Output is UTF-8 without a BOM,
with `\n` (LF) records on every OS and CSV quoting for commas, double quotes, and
line breaks, so Windows and Ubuntu produce byte-identical files (check with
`sha256sum` / `Get-FileHash`). UNKNOWN_DEVICE has an empty port column.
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
official validation compatibility without the real V1–V7 files. They run with
`./mvnw test` (via `MainStyleSuiteTest`); symlink cases are skipped on Windows
without Developer Mode.
