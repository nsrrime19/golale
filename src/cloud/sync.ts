import { type Data, parseData } from "../model";
export type RemoteSnapshot = {
  revision: number;
  payload: Data;
  updated_at: string;
};
export type SyncMeta = { userId: string; revision: number; hash: string };
export type SyncDecision =
  "publish" | "download" | "unchanged" | "conflict" | "first-upload" | "choose";
// Stable across JSONB's object-key reordering; array order is intentionally preserved.
export function canonical(value: unknown): string {
  if (Array.isArray(value)) return "[" + value.map(canonical).join(",") + "]";
  if (value && typeof value === "object")
    return (
      "{" +
      Object.entries(value)
        .filter(([, v]) => v !== undefined)
        .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
        .map(([k, v]) => JSON.stringify(k) + ":" + canonical(v))
        .join(",") +
      "}"
    );
  return JSON.stringify(value);
}
export async function fingerprint(data: Data): Promise<string> {
  const bytes = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(canonical(data)),
  );
  return Array.from(new Uint8Array(bytes), (n) =>
    n.toString(16).padStart(2, "0"),
  ).join("");
}
export function syncDecision(
  localHash: string,
  meta: SyncMeta | null,
  remoteRevision: number | null,
  uid: string,
): SyncDecision {
  if (!meta || meta.userId !== uid)
    return remoteRevision === null ? "first-upload" : "choose";
  if (remoteRevision === null) return "conflict";
  if (remoteRevision < meta.revision) return "conflict";
  const dirty = localHash !== meta.hash;
  if (remoteRevision > meta.revision) return dirty ? "conflict" : "download";
  return dirty ? "publish" : "unchanged";
}
export function decodeRemote(value: unknown): RemoteSnapshot | null {
  if (value === null) return null;
  if (!value || typeof value !== "object")
    throw new Error("Invalid cloud response");
  const r = value as RemoteSnapshot;
  if (
    !Number.isSafeInteger(r.revision) ||
    r.revision < 1 ||
    typeof r.updated_at !== "string"
  )
    throw new Error("Invalid cloud revision");
  return { ...r, payload: parseData(r.payload) };
}
export const syncMetaKey = "golale-cloud-base-v1";
export function loadMeta(): SyncMeta | null {
  try {
    const x = JSON.parse(localStorage.getItem(syncMetaKey) || "null");
    return x &&
      typeof x.userId === "string" &&
      typeof x.hash === "string" &&
      Number.isSafeInteger(x.revision) &&
      x.revision > 0
      ? x
      : null;
  } catch {
    return null;
  }
}
export function saveMeta(value: SyncMeta) {
  localStorage.setItem(syncMetaKey, JSON.stringify(value));
}
