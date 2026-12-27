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
const { parseDevices, score, byBrand } = await import("../src/lib/devices.ts");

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

test("phones are grouped by brand, most working parts first", () => {
  const md = table(
    "| Acme 1 | a1 | x | WIP | no | no | no |",
    "| Zed 1 | z1 | x | works | works | no | no |",
    "| Acme 2 | a2 | x | works | no | no | no |",
    "| Zed 2 | z2 | x | testing | testing | testing | testing |",
    "| Acme 3 | a3 | x | testing | testing | testing | testing |",
  );
  assert.deepEqual(byBrand(parseDevices(md).devices).map((d) => d.codename), ["z1", "z2", "a2", "a3", "a1"]);
});

const { acceptedByInstaller } = await import("../src/lib/descriptors.ts");
test("a phone counts as installable only by the installer's own rule", () => {
  const ok = 'BOOT_IMAGES="boot dtbo"\nUFS_RW="boot_b dtbo_b userdata"\n';
  assert.equal(acceptedByInstaller(ok), true);
  assert.equal(acceptedByInstaller(`BOOT_METHOD=android-v4\n${ok}`), true);
  assert.equal(acceptedByInstaller(`BOOT_METHOD=qcom-abl\n${ok}`), false);
  assert.equal(acceptedByInstaller('BOOT_METHOD=ram-only\nBOOT_IMAGES=""\nUFS_RW=""\n'), false);
  assert.equal(acceptedByInstaller('BOOT_IMAGES=""\nUFS_RW=""\n'), false);
});

const { parseLatest } = await import("../src/lib/releases.ts");
test("a release that isn't what the server should send stops the build", () => {
  const m = {
    format: 1, codename: "a", version: "2026.11.24", label: "developer preview", bundle_tar_size: 5, bundle_tar_sha256: "0".repeat(64),
    bundle_tar: "https://pkgs.omamobile.org/releases/a/2026.11.24/omamobile-a-2026.11.24.tar",
  };
  assert.equal(parseLatest(m, "a").file, "omamobile-a-2026.11.24.tar");
  assert.throws(() => parseLatest(m, "b"), /codename/);
  assert.throws(() => parseLatest({ ...m, bundle_tar: "https://example.com/x.tar" }, "a"), /bundle_tar/);
});
