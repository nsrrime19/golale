import { isTauri, invoke } from "@tauri-apps/api/core";
import { type Reminder } from "../reminders";
export const isAndroid = () =>
  isTauri() && /Android/i.test(navigator.userAgent);
export async function notificationPermission(
  request = false,
): Promise<boolean> {
  if (isTauri()) {
    const n = await import("@tauri-apps/plugin-notification");
    if (await n.isPermissionGranted()) return true;
    return request && (await n.requestPermission()) === "granted";
  }
  if (!("Notification" in window)) return false;
  if (Notification.permission === "granted") return true;
  return request && (await Notification.requestPermission()) === "granted";
}
export async function showSystemNotification(
  title: string,
  body: string,
  id = 99,
): Promise<void> {
  if (!(await notificationPermission()))
    throw new Error("Permission not granted");
  if (isTauri()) {
    if (/Windows/i.test(navigator.userAgent)) {
      await invoke("show_windows_notification", { title, body });
      return;
    }
    const n = await import("@tauri-apps/plugin-notification");
    if (isAndroid())
      await n.createChannel({
        id: "academy-reminders",
        name: "یادآوری آموزشگاه",
        importance: n.Importance.High,
        visibility: n.Visibility.Private,
      });
    await invoke("plugin:notification|notify", {
      options: {
        id,
        title,
        body,
        channelId: isAndroid() ? "academy-reminders" : undefined,
        visibility: n.Visibility.Private,
      },
    });
  } else new Notification(title, { body, tag: "golale-" + id });
}
export async function scheduleAndroid(reminders: Reminder[]) {
  if (!isAndroid()) return;
  const n = await import("@tauri-apps/plugin-notification");
  const queued = await n.pending();
  const owned = queued
    .filter((r) => r.id >= 100000000 && r.id < 2000000000)
    .map((r) => r.id);
  if (owned.length) await n.cancel(owned);
  if (!(await notificationPermission()))
    throw new Error("Permission not granted");
  await n.createChannel({
    id: "academy-reminders",
    name: "یادآوری آموزشگاه",
    importance: n.Importance.High,
    visibility: n.Visibility.Private,
  });
  for (const r of reminders.filter((r) => r.at > Date.now()).slice(0, 60))
    await invoke("plugin:notification|notify", {
      options: {
        id: r.id,
        title: r.title,
        body: r.body,
        channelId: "academy-reminders",
        visibility: n.Visibility.Private,
        schedule: n.Schedule.at(new Date(r.at)),
      },
    });
}
export async function cancelAndroidReminders() {
  if (!isAndroid()) return;
  const n = await import("@tauri-apps/plugin-notification");
  const list = await n.pending();
  const ids = list
    .filter((r) => r.id >= 100000000 && r.id < 2000000000)
    .map((r) => r.id);
  if (ids.length) await n.cancel(ids);
}
