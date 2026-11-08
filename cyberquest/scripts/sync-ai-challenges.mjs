// Server owns answers. React imports only this verified public projection.
import { readFile, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";

const source = new URL("../app/src/main/resources/ai/challenges.json", import.meta.url);
const destination = new URL("../frontend/src/data/publicChallenges.json", import.meta.url);
const read = async path => JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(await readFile(path)));
const catalog = await read(source);
const hidden = new Set(["answer", "correctOptionId", "explanation", "clues", "indicators", "recommendation"]);
const bilingual = value => assert.ok(value?.ro?.trim() && value?.en?.trim(), "Both translations are required");
for (const [kind, count] of Object.entries({ phishing: 8, password: 7, awareness: 4 })) {
  const rows = catalog[kind];
  assert.equal(rows.length, count, `${kind} count changed`);
  assert.equal(new Set(rows.map(row => row.id)).size, count, "Duplicate ID");
  for (const row of rows) {
    assert.match(row.id, /^[A-Za-z0-9_-]{1,80}$/);
    bilingual(row.explanation);
    if (kind === "phishing") {
      bilingual(row.content); assert.ok(["safe", "suspicious"].includes(row.answer));
    } else {
      bilingual(row.question);
      assert.equal(new Set(row.options.map(option => option.id)).size, row.options.length);
      assert.equal(row.options.filter(option => option.id === row.correctOptionId).length, 1);
      row.options.forEach(option => bilingual(option.text));
    }
  }
}
const projection = Object.fromEntries(Object.entries(catalog).map(([kind, rows]) =>
  [kind, rows.map(row => Object.fromEntries(Object.entries(row).filter(([key]) => !hidden.has(key))))]));
if (process.argv.includes("--write")) await writeFile(destination, JSON.stringify(projection, null, 2) + "\n", "utf8");
assert.deepEqual(await read(destination), projection, "Public catalog is stale; run node scripts/sync-ai-challenges.mjs --write");
console.log("PASS: 19 bilingual challenges, unique IDs, valid answer keys, and matching answer-free public catalog.");
