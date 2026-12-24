// The scores and the checks on DEVICES.md. Run with `npm test`.
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

const table = (...rows) => `## Matrix

| Device | Codename | SoC | Boot | GPU | NFC | AoC |
| --- | --- | --- | --- | --- | --- | --- |
${rows.join("\n")}
`;
const good = table(
  "| Phone A ([notes](a.md)) | a | x | works | works (opt-in) (a note) | partial | - |",
  "| Phone B | b | x | testing | WIP | no | testing |",
);

// The module reads DEVICES.md when it is imported, so give it one first.
const repo = mkdtempSync(join(tmpdir(), "omamobile-test-"));
mkdirSync(join(repo, "docs"));
writeFileSync(join(repo, "docs", "DEVICES.md"), good);
process.env.OMAMOBILE_REPO = repo;
const { parseDevices, score } = await import("../src/lib/devices.ts");

test("only works counts, and hardware a phone lacks leaves the total", () => {
  const [a, b] = parseDevices(good).devices;
  assert.deepEqual(score(a), { works: "2 of 3 parts work", more: "1 partial" });
  assert.deepEqual(score(b), { works: "0 of 4 parts work", more: "2 testing" });
});

test("an unknown status stops the build and names the cell", () => {
  assert.throws(() => parseDevices(table("| Phone C | c | x | wroks | no | no | no |")), /c, Boot: "wroks"/);
});

test("an escaped pipe and an aligned separator are valid", () => {
  const md = good.replace("(a note)", "(`a \\| b`)").replace("| --- | --- |", "| :--- | :---: |");
  const [a] = parseDevices(md).devices;
  assert.equal(a.cells.GPU.detail, "`a | b`");
  assert.equal(score(a).works, "2 of 3 parts work");
});

test("a row with a missing cell stops the build", () => {
  assert.throws(() => parseDevices(table("| Phone C | c | x | works | no | no |")), /c: 6 columns, the matrix has 7/);
});
