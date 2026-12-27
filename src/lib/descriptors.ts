// Which phones the main repository's installer accepts, from their device
// descriptors (device/<codename>/device.conf). The rule is tools/install-phone's
// own: BOOT_METHOD android-v4 (or left out), with BOOT_IMAGES and UFS_RW set.
// A "ram-only" phone, or one that starts another way, can't be installed on yet.
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { REPO_DIR } from "./devices.ts";

export function acceptedByInstaller(conf: string): boolean {
  const value = (key: string) => conf.match(new RegExp(`^${key}=(?:"([^"]*)"|'([^']*)'|(\\S*))`, "m"))?.slice(1).find((v) => v !== undefined);
  return (value("BOOT_METHOD") ?? "android-v4") === "android-v4" && Boolean(value("BOOT_IMAGES")) && Boolean(value("UFS_RW"));
}

export function installerAccepts(codename: string): boolean {
  const dir = resolve(REPO_DIR, "device");
  // Without the descriptors every phone would look uninstallable: stop instead.
  if (!existsSync(dir)) throw new Error(`${dir} is missing: the Install page needs the main repository's device/*/device.conf`);
  const conf = resolve(dir, codename, "device.conf");
  return existsSync(conf) && acceptedByInstaller(readFileSync(conf, "utf8"));
}
