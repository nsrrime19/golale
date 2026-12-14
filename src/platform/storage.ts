import { isTauri } from "@tauri-apps/api/core";
import { type Data, validData } from "../model";
export const storageKey = "golale-v1";
export interface Repository {
  load(): Promise<Data | null>;
  save(data: Data): Promise<void>;
}
function decode(value: string): Data {
  const data: unknown = JSON.parse(value);
  if (!validData(data)) throw new Error("Invalid or incompatible database");
  return data;
}
export function browserRepository(
  storage: Pick<Storage, "getItem" | "setItem">,
): Repository {
  return {
    async load() {
      const raw = storage.getItem(storageKey);
      return raw === null ? null : decode(raw);
    },
    async save(data) {
      if (!validData(data)) throw new Error("Invalid data");
      storage.setItem(storageKey, JSON.stringify(data));
    },
  };
}
export interface SqlConnection {
  select<T>(sql: string, values?: unknown[]): Promise<T>;
  execute(sql: string, values?: unknown[]): Promise<unknown>;
}
export function sqliteRepository(db: SqlConnection): Repository {
  return {
    async load() {
      const rows = await db.select<{ payload: string }[]>(
        "SELECT payload FROM app_state WHERE id = 1",
      );
      return rows.length ? decode(rows[0].payload) : null;
    },
    async save(data) {
      if (!validData(data)) throw new Error("Invalid data");
      await db.execute(
        "INSERT INTO app_state (id, payload, updated_at) VALUES (1, $1, $2) ON CONFLICT(id) DO UPDATE SET payload = excluded.payload, updated_at = excluded.updated_at",
        [JSON.stringify(data), new Date().toISOString()],
      );
    },
  };
}
export async function createRepository(): Promise<Repository> {
  if (!isTauri()) return browserRepository(localStorage);
  const { default: Database } = await import("@tauri-apps/plugin-sql");
  return sqliteRepository(await Database.load("sqlite:golale.db"));
}
