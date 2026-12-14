import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
const android = process.argv.includes("--android");
const windows = process.argv.includes("--windows");
let missing = 0;
function check(label, command, args = ["--version"]) {
  const result = spawnSync(command, args, {
    encoding: "utf8",
    timeout: 15000,
    shell: process.platform === "win32",
  });
  const ok = result.status === 0;
  console.log(
    `${ok ? "OK" : "MISSING"} ${label}: ${ok ? (result.stdout || result.stderr).trim().split("\n")[0] : "not available"}`,
  );
  if (!ok) missing++;
  return ok;
}
check("Node.js", "node");
check("npm", "npm");
check("Rust compiler", "rustc");
check("Cargo", "cargo");
check("Rustup", "rustup");
if (android) {
  check("Java JDK", "java", ["-version"]);
  check("Java compiler", "javac", ["-version"]);
  for (const name of ["JAVA_HOME", "ANDROID_HOME", "NDK_HOME"]) {
    const value = process.env[name];
    const ok = Boolean(value && existsSync(value));
    console.log(`${ok ? "OK" : "MISSING"} ${name}${ok ? " = " + value : ""}`);
    if (!ok) missing++;
  }
  const sdk = process.env.ANDROID_HOME;
  const sdkmanager = sdk
    ? join(
        sdk,
        "cmdline-tools",
        "latest",
        "bin",
        process.platform === "win32" ? "sdkmanager.bat" : "sdkmanager",
      )
    : "sdkmanager";
  check("Android SDK manager", sdkmanager, ["--version"]);
  const targets = spawnSync("rustup", ["target", "list", "--installed"], {
    encoding: "utf8",
    timeout: 15000,
  });
  for (const target of ["aarch64-linux-android", "armv7-linux-androideabi"]) {
    const ok =
      targets.status === 0 && targets.stdout.split(/\s+/).includes(target);
    console.log(`${ok ? "OK" : "MISSING"} Rust target ${target}`);
    if (!ok) missing++;
  }
}
if (windows && process.platform !== "win32") {
  console.log(
    "MISSING Native Windows host: build and test the installer on Windows, not this Linux host.",
  );
  missing++;
}
console.log(
  missing
    ? `\nNot ready: ${missing} prerequisite(s) missing. No installer has been produced.`
    : "\nTool checks passed. Native compilation and device tests are still required.",
);
process.exitCode = missing ? 1 : 0;
