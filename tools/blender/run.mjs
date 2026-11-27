// Runs a Blender build script headless. --factory-startup ignores the user's add-ons and startup file,
// arguments after the npm script name are forwarded (`npm run assets:journey -- city reef`), and a
/// timeout keeps a hung Blender from blocking forever (BLENDER_TIMEOUT_MS, default 30 minutes).
// Pinned: Blender 5.2.5 LTS from the shared install; BLENDER_BIN overrides the path, the version is checked.
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const PINNED = "C:/tools/blender/blender-5.2.5-windows-x64/blender.exe";

export function runBlender(scriptName, args = process.argv.slice(2)) {
  const executable = process.env.BLENDER_BIN || PINNED;
  if (!existsSync(executable)) {
    console.error(`Blender 5.2.5 LTS not found at ${executable}. Set BLENDER_BIN to its blender.exe.`);
    return 1;
  }
  const version = (spawnSync(executable, ["--version"], { encoding: "utf8", windowsHide: true }).stdout ?? "").split(/\r?\n/)[0].trim();
  if (!/^Blender 5\.2\.5\b/.test(version)) {
    console.error(`Need Blender 5.2.5 LTS at ${executable}, got "${version}".`);
    return 1;
  }
  const script = fileURLToPath(new URL(`./${scriptName}`, import.meta.url));
  const timeout = Number(process.env.BLENDER_TIMEOUT_MS) || 30 * 60 * 1000;
  const result = spawnSync(executable, ["--background", "--factory-startup", "--python-exit-code", "1", "--python", script, "--", ...args],
    { stdio: "inherit", windowsHide: true, timeout, killSignal: "SIGKILL" });
  if (result.error?.code === "ETIMEDOUT") {
    console.error(`Blender did not finish ${scriptName} within ${Math.round(timeout / 60000)} minutes.`);
    return 1;
  }
  if (result.error) {
    console.error("Blender could not start. Set BLENDER_BIN to the Blender 5.2.5 LTS executable.");
    return 1;
  }
  return result.status ?? 1;
}
