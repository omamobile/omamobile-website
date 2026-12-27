// Device data, read from the main repository's docs/DEVICES.md at build time.
// The site never hand-copies a status: every cell here comes from that file.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

export const REPO_URL = "https://github.com/omamobile/omamobile";
export const REPO_DIR = resolve(process.env.OMAMOBILE_REPO ?? "../omarchy-mobile");
const DOCS_DIR = "docs";

export type Status = "works" | "testing" | "partial" | "wip" | "built" | "boots" | "no" | "none";

export interface Cell {
  status: Status;
  label: string; // the status word as written ("works", "WIP", ...)
  detail: string; // inline markdown after the status word, without its parentheses
}

export interface Subsystem {
  name: string;
  cell: Cell;
  notes: string; // inline markdown
  plan: string; // inline markdown links to the plans
}

export interface Device {
  name: string; // inline markdown, e.g. "Pixel 9a ([notes](...))"
  title: string; // plain text, e.g. "Pixel 9a"
  codename: string;
  soc: string;
  cells: Record<string, Cell>;
  detail?: Subsystem[]; // the "<codename> in detail" table, when there is one
}

export interface Wanted {
  title: string;
  codename: string;
  soc: string;
  start: string; // inline markdown
}

const STATUS_WORDS: Record<string, Status> = {
  works: "works", testing: "testing", partial: "partial", wip: "wip",
  built: "built", boots: "boots", no: "no", "-": "none",
};

export const STATUS_TEXT: Record<Status, string> = {
  works: "Works",
  testing: "Testing",
  partial: "Partial",
  wip: "In progress",
  built: "Built",
  boots: "Firmware runs",
  no: "Not yet",
  none: "Not on this device",
};

function splitRow(line: string): string[] {
  // A table row. "\|" is a "|" inside a cell, as in GitHub's tables.
  return line.trim().replace(/^\|/, "").replace(/(?<!\\)\|$/, "").split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, "|"));
}

function tables(section: string): string[][][] {
  const out: string[][][] = [];
  let cur: string[][] | null = null;
  for (const line of section.split("\n")) {
    if (line.trim().startsWith("|")) {
      if (/^\|\s*:?-{3}/.test(line.trim())) continue;
      (cur ??= []).push(splitRow(line));
    } else if (cur) {
      out.push(cur);
      cur = null;
    }
  }
  if (cur) out.push(cur);
  return out;
}

function sections(md: string): Map<string, string> {
  const map = new Map<string, string>();
  const parts = md.split(/^## /m).slice(1);
  for (const p of parts) {
    const nl = p.indexOf("\n");
    map.set(p.slice(0, nl).trim(), p.slice(nl + 1));
  }
  return map;
}

export function plain(md: string): string {
  return md
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[*_`]/g, "")
    .trim();
}

// A status word the legend doesn't have throws, so a typo in DEVICES.md stops
// the build instead of going live as "Not yet". `where` names the cell.
export function parseCell(text: string, where = "a cell"): Cell {
  // "works (opt-in)" is its own term in DEVICES.md's legend: verified, and
  // off until the owner turns it on. It keeps "works"'s colour and weight,
  // and the label says opt-in, so the bracket isn't read as the detail.
  const m = text.match(/^\s*(works|testing|partial|WIP|built|boots|no|-)(?![A-Za-z])\s*(\(opt-in\))?\s*(?:\((.*)\))?\s*(.*)$/is);
  if (!m) throw new Error(`DEVICES.md, ${where}: "${text.slice(0, 60)}" doesn't start with a status from the legend`);
  const word = m[1];
  const label = m[2] ? `${word} (opt-in)` : word;
  const detail = [m[3], m[4]].filter(Boolean).join(" ").trim();
  return { status: STATUS_WORDS[word.toLowerCase()], label, detail };
}

export function parseDevices(md: string) {
  const secs = sections(md);

  const [matrix] = tables(secs.get("Matrix") ?? "");
  const header = matrix[0];
  const subsystems = header.slice(3);
  const devices: Device[] = matrix
    .slice(1)
    .filter((r) => !r[0].startsWith("*")) // the template row
    .map((r) => {
      if (r.length !== header.length) throw new Error(`DEVICES.md, ${plain(r[1] ?? r[0])}: ${r.length} columns, the matrix has ${header.length}`);
      const cells: Record<string, Cell> = {};
      subsystems.forEach((s, i) => (cells[s] = parseCell(r[3 + i], `${plain(r[1])}, ${s}`)));
      return { name: r[0], title: plain(r[0].replace(/\(.*\)/, "")), codename: plain(r[1]), soc: plain(r[2]), cells };
    });

  for (const [title, body] of secs) {
    const m = title.match(/^(\S+) \(.*\) in detail$/);
    if (!m) continue;
    const dev = devices.find((d) => d.codename === m[1]);
    const [t] = tables(body);
    if (dev && t) dev.detail = t.slice(1).map((r) => ({ name: r[0], cell: parseCell(r[1] ?? "", `${m[1]} in detail, ${r[0]}`), notes: r[2] ?? "", plan: r[3] ?? "" }));
  }

  // "Shared hardware": an intro paragraph, then one "- " line per family.
  const sharedMd = secs.get("Shared hardware") ?? "";
  const sharedLines = sharedMd.split("\n");
  const shared = {
    intro: sharedLines.filter((l) => l.trim() && !l.startsWith("- ") && !l.startsWith("Shared hardware")).join(" ").trim(),
    items: sharedLines.filter((l) => l.startsWith("- ")).map((l) => l.slice(2).trim()),
  };

  const [w] = tables(secs.get("Wanted") ?? "");
  const wanted: Wanted[] = (w ?? []).slice(1).map((r) => ({ title: plain(r[0]), codename: plain(r[1]), soc: plain(r[2]), start: r[3] }));

  return { devices, subsystems, wanted, shared };
}

export const { devices, subsystems, wanted, shared } = parseDevices(
  readFileSync(resolve(REPO_DIR, DOCS_DIR, "DEVICES.md"), "utf8"),
);
export const reference = devices[0];

// Wanted phones that no port covers yet ("Pixel 8, 8 Pro, 8a" lists three codenames).
const ported = new Set(devices.map((d) => d.codename));
export const unclaimed = wanted.filter((w) => !w.codename.split(/,\s*/).some((c) => ported.has(c)));

// Inline markdown to HTML: links, code, bold, italics. Relative links point
// into the main repository on GitHub.
export function inline(md: string): string {
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const href = (u: string) => {
    if (/^https?:/.test(u)) return u;
    if (u.startsWith("#")) return `${REPO_URL}/blob/main/${DOCS_DIR}/DEVICES.md${u}`;
    const path = new URL(u, `https://x/${DOCS_DIR}/`).pathname.slice(1);
    return `${REPO_URL}/blob/main/${path}`;
  };
  return esc(md)
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, t, u) => `<a href="${href(u.replace(/&amp;/g, "&"))}">${t}</a>`)
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[\s(])\*([^*]+)\*/g, "$1<em>$2</em>");
}

// The parts a device has: a "-" cell means the hardware doesn't exist on it.
export function parts(d: Device): { name: string; cell: Cell }[] {
  return subsystems.map((name) => ({ name, cell: d.cells[name] })).filter((p) => p.cell && p.cell.status !== "none");
}

export function countStatus(d: Device, ...status: Status[]): number {
  return parts(d).filter((p) => status.includes(p.cell.status)).length;
}

// The one place a score is made, so every page shows the same numbers. Only
// "works" counts towards the score; partial and testing are named beside it.
export function score(d: Device): { works: string; more: string } {
  const more = (["partial", "testing"] as const)
    .map((s) => ({ s, n: countStatus(d, s) }))
    .filter(({ n }) => n > 0)
    .map(({ s, n }) => `${n} ${s}`)
    .join(" · ");
  return { works: `${countStatus(d, "works")} of ${parts(d).length} parts work`, more };
}

// Every device, grouped by brand, furthest along first. "Furthest along" is the
// number of working parts, and then progress: a working part counts 3, a part in
// testing or partial 2, one in progress (WIP, built, boots) 1. The brand whose
// best phone is furthest along leads. Ties keep the order of DEVICES.md.
const WEIGHT: Record<Status, number> = { works: 3, testing: 2, partial: 2, wip: 1, built: 1, boots: 1, no: 0, none: 0 };
const progress = (d: Device) => parts(d).reduce((n, p) => n + WEIGHT[p.cell.status], 0);
const brand = (d: Device) => d.title.split(" ")[0]; // "Pixel 7 Pro" is a Pixel, "Samsung Galaxy S20 FE" a Samsung

export function brands(list: Device[]): { name: string; phones: Device[] }[] {
  const best = [...list].sort((a, b) => countStatus(b, "works") - countStatus(a, "works") || progress(b) - progress(a));
  return [...new Set(best.map(brand))].map((name) => ({ name, phones: best.filter((d) => brand(d) === name) }));
}
export const byBrand = (list: Device[]) => brands(list).flatMap((b) => b.phones);
export const ordered = byBrand(devices);
