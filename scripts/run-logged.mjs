// Preserve normal tool output and emit a short build-failure annotation in Actions.
// This keeps diagnostics available through the check API as well as full CI logs.
import { spawn } from "node:child_process";
const [command, ...args] = process.argv.slice(2);
if (!command) throw new Error("Expected a command");
let tail = "";
const child = spawn(command, args, {
  shell: process.platform === "win32",
  env: process.env,
  stdio: ["inherit", "pipe", "pipe"],
});
const record = (chunk, stream) => {
  stream.write(chunk);
  tail = (tail + chunk.toString()).slice(-18000);
};
child.stdout.on("data", (chunk) => record(chunk, process.stdout));
child.stderr.on("data", (chunk) => record(chunk, process.stderr));
child.on("error", (error) => {
  console.error(error.message);
  process.exitCode = 1;
});
child.on("close", (code) => {
  if (code !== 0) {
    const message = tail
      .split("\n")
      .slice(-65)
      .join("\n")
      .replace(/%/g, "%25")
      .replace(/\r/g, "%0D")
      .replace(/\n/g, "%0A");
    console.error(
      `::error title=Native build failed::${message || "Tool failed without output"}`,
    );
  }
  process.exitCode = code ?? 1;
});
