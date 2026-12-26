// Finished releases, read at build time from the release server's
// <codename>/latest.json, which tools/release-upload --latest writes in the main
// repository. Every phone on the site is looked up, so a phone's first release
// appears by itself at the next build. The site never hand-copies a version, a
// size or a checksum. The installer checks the signature itself.
//
// A 404 means "no release yet". Anything else unexpected stops the build, so
// the site already online stays up instead of losing its download.
// RELEASES_OFFLINE=1 builds without the server, showing no releases.
import { devices, type Device } from "./devices.ts";

export const RELEASES_URL = "https://pkgs.omamobile.org/releases";

export interface Release {
  version: string;
  label: string; // "developer preview"
  file: string;
  url: string;
  size: number;
  sha256: string;
}

export function parseLatest(m: any, codename: string): Release {
  const bad = (what: string): never => {
    throw new Error(`${codename}/latest.json: unexpected ${what}`);
  };
  if (m?.format !== 1) bad("format");
  if (m.codename !== codename) bad("codename");
  if (!/^20\d{2}\.\d{2}\.\d{2}(\.[1-9]\d*)?$/.test(m.version)) bad("version");
  if (!/^[A-Za-z0-9 ._-]+$/.test(m.label)) bad("label");
  const file = `omamobile-${codename}-${m.version}.tar`;
  if (m.bundle_tar !== `${RELEASES_URL}/${codename}/${m.version}/${file}`) bad("bundle_tar");
  if (!Number.isSafeInteger(m.bundle_tar_size) || m.bundle_tar_size <= 0) bad("bundle_tar_size");
  if (!/^[0-9a-f]{64}$/.test(m.bundle_tar_sha256)) bad("bundle_tar_sha256");
  return { version: m.version, label: m.label, file, url: m.bundle_tar, size: m.bundle_tar_size, sha256: m.bundle_tar_sha256 };
}

async function latest(codename: string): Promise<Release | null> {
  const url = `${RELEASES_URL}/${codename}/latest.json`;
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(15_000) });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
      return parseLatest(await res.json(), codename);
    } catch (e) {
      if (attempt === 3) throw e;
      await new Promise((r) => setTimeout(r, 2000 * attempt));
    }
  }
}

let loaded: Promise<{ device: Device; release: Release }[]> | undefined;
export function loadReleases() {
  return (loaded ??= process.env.RELEASES_OFFLINE
    ? Promise.resolve([])
    : Promise.all(devices.map(async (device) => ({ device, release: await latest(device.codename) }))).then((all) =>
        all.flatMap(({ device, release }) => (release ? [{ device, release }] : [])),
      ));
}

export const size = (bytes: number) => (bytes >= 1e9 ? `${(bytes / 1e9).toFixed(1)} GB` : `${Math.round(bytes / 1e6)} MB`);
