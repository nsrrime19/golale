import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { sqliteRepository, type SqlConnection } from "../src/platform/storage";
import { emptyData, demoData } from "../src/model";
test("real SQLite migration and app-state persistence round-trip", async () => {
  const db = new DatabaseSync(":memory:");
  try {
    db.exec(
      readFileSync(
        new URL("../src-tauri/migrations/001_app_state.sql", import.meta.url),
        "utf8",
      ),
    );
    const connection: SqlConnection = {
      async select<T>(sql, values = []) {
        return db
          .prepare(sql)
          .all(
            Object.fromEntries(
              values.map((value, i) => [`$${i + 1}`, value as string | number]),
            ),
          ) as T;
      },
      async execute(sql, values = []) {
        return db
          .prepare(sql)
          .run(
            Object.fromEntries(
              values.map((value, i) => [`$${i + 1}`, value as string | number]),
            ),
          );
      },
    };
    const repo = sqliteRepository(connection);
    await repo.save(demoData());
    assert.deepEqual(await repo.load(), demoData());
    await repo.save(emptyData());
    assert.deepEqual(await repo.load(), emptyData());
    assert.equal(db.prepare("SELECT count(*) AS n FROM app_state").get()!.n, 1);
    assert.throws(() =>
      db.prepare("INSERT INTO app_state VALUES (2, ?, ?)").run("{}", "now"),
    );
    assert.throws(() =>
      db.prepare("UPDATE app_state SET payload = ?").run("broken"),
    );
  } finally {
    db.close();
  }
});
test("native configuration has stable identity, restrictive CSP and no remote capability", () => {
  const config = JSON.parse(
    readFileSync(
      new URL("../src-tauri/tauri.conf.json", import.meta.url),
      "utf8",
    ),
  );
  const capability = JSON.parse(
    readFileSync(
      new URL("../src-tauri/capabilities/default.json", import.meta.url),
      "utf8",
    ),
  );
  assert.equal(config.identifier, "com.golale.academy");
  assert.ok(config.app.security.csp.includes("default-src 'self'"));
  assert.ok(!config.app.security.csp.includes("unsafe-eval"));
  assert.equal(capability.remote, undefined);
  assert.ok(capability.permissions.includes("dialog:allow-message"));
  assert.ok(!capability.permissions.includes("dialog:allow-confirm"));
  assert.deepEqual(config.bundle.targets, ["nsis"]);
  assert.equal(config.bundle.windows.nsis.installMode, "currentUser");
});

test("Windows upgrade uses a stable identity and in-place installer without uninstall choice", () => {
  const config = JSON.parse(
    readFileSync(
      new URL("../src-tauri/tauri.conf.json", import.meta.url),
      "utf8",
    ),
  );
  assert.equal(config.productName, "Golale");
  assert.equal(config.bundle.windows.allowDowngrades, false);
  assert.equal(config.bundle.windows.nsis.template, "windows/installer.nsi");
  const template = readFileSync(
    new URL("../src-tauri/windows/installer.nsi", import.meta.url),
    "utf8",
  );
  assert.doesNotMatch(template, /^Page custom PageReinstall/m);
  const init = template.split("Function .onInit")[1].split("FunctionEnd")[0];
  assert.match(init, /StrCpy \$UpdateMode 1/);
  assert.doesNotMatch(init, /GetOptions.*UpdateMode/);
  assert.match(init, /Call RestorePreviousInstallLocation/);
  assert.match(template, /CheckIfAppIsRunning/);
});
