import { execFileSync } from "node:child_process";
const repo = process.env.GITHUB_REPOSITORY || "nsrrime19/golale";
const api = (args) =>
  execFileSync("gh", ["api", ...args], { encoding: "utf8" });
const pages = [];
for (let page = 1; ; page++) {
  const result = JSON.parse(
    api([`repos/${repo}/actions/artifacts?per_page=100&page=${page}`]),
  );
  pages.push(result);
  if (result.artifacts.length < 100) break;
}
const artifacts = pages
  .flatMap((p) => p.artifacts)
  .filter((a) =>
    /^golale-(windows-unsigned|android-universal-debug|android-arm64-debug|interface-check)-/.test(
      a.name,
    ),
  );
const groups = new Map();
for (const a of artifacts.filter((a) => !a.expired)) {
  const id = a.workflow_run.id;
  if (!groups.has(id)) groups.set(id, []);
  groups.get(id).push(a);
}
const complete = [...groups]
  .filter(
    ([, as]) =>
      as.some((a) => a.name.startsWith("golale-windows-")) &&
      as.some((a) => a.name.startsWith("golale-android-")),
  )
  .sort((a, b) => b[0] - a[0]);
if (complete.length < 2)
  throw Error("Refusing cleanup: fewer than two complete installer pairs");
const keep = new Set(complete.slice(0, 2).map(([id]) => id));
for (const a of artifacts)
  if (!keep.has(a.workflow_run.id)) {
    console.log(`Deleting old build artifact: ${a.name} (${a.id})`);
    api(["--method", "DELETE", `repos/${repo}/actions/artifacts/${a.id}`]);
  }
console.log("Retained installer builds:", [...keep].join(", "));
