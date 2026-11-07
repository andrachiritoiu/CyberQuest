#!/usr/bin/env bash
# Local Java 21 verification; no Maven, source edits, or external downloads.
set -euo pipefail
cd -- "$(dirname -- "${BASH_SOURCE[0]}")"
mkdir -p target
classes_dir="$(mktemp -d target/verification-classes.XXXXXX)"
find src/main/java src/test/java -name '*.java' -print | LC_ALL=C sort > target/verification-sources.txt
java -version
java -m jdk.compiler/com.sun.tools.javac.Main \
  -source 21 -target 21 -Xlint:all -Werror \
  -d "$classes_dir" @target/verification-sources.txt
tests=(
  com.cyberquest.engine.NmapXmlParserTest
  com.cyberquest.engine.analysis.DetectionEngineTest
  com.cyberquest.engine.analysis.OfficialDetectionRulesTest
  com.cyberquest.engine.batch.BatchAnalysisTest
  com.cyberquest.engine.analysis.B6AnalysisTest
  com.cyberquest.engine.B7RobustnessTest
  com.cyberquest.engine.mission.MissionEngineTest
)
for test_class in "${tests[@]}"; do
  java -cp "$classes_dir" "$test_class"
done
printf '%s\n' "$classes_dir" > target/verification-classpath.txt
printf 'All seven test runners completed. Compiled classes: %s\n' "$classes_dir"
