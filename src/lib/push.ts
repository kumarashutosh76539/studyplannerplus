import { supabase } from "@/integrations/supabase/client";

/** Public VAPID key (safe to ship to the client). */
export const VAPID_PUBLIC_KEY =
  "BEYvCNXswxmMFSaWj6qxpXeJ55sll31bXp8hf1XeakY5fdezmFtHqjJAOTZovzf3Gid7DKpPlO8Q6Qd0mDtQaCQ";

export const pushSupported = () =>
  typeof window !== "undefined" &&
  "serviceWorker" in navigator &&
  "PushManager" in window &&
  "Notification" in window;

function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  const output = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) output[i] = raw.charCodeAt(i);
  return output;
}

function bufToBase64Url(buf: ArrayBuffer | null) {
  if (!buf) return "";
  const bytes = new Uint8Array(buf);
  let binary = "";
  bytes.forEach((b) => (binary += String.fromCharCode(b)));
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** Subscribe this device to daily routine push reminders. */
export async function enableDailyPush(reminderHour: number): Promise<{ ok: boolean; reason?: string }> {
  if (!pushSupported()) return { ok: false, reason: "unsupported" };

  const permission =
    Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
  if (permission !== "granted") return { ok: false, reason: "denied" };

  const reg = await navigator.serviceWorker.getRegistration() ?? await navigator.serviceWorker.ready;
  if (!reg) return { ok: false, reason: "no-sw" };

  let sub = await reg.pushManager.getSubscription();
  if (!sub) {
    sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
    });
  }

  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { ok: false, reason: "no-user" };

  const { error } = await supabase.from("push_subscriptions").upsert(
    {
      user_id: auth.user.id,
      endpoint: sub.endpoint,
      p256dh: bufToBase64Url(sub.getKey("p256dh")),
      auth: bufToBase64Url(sub.getKey("auth")),
      enabled: true,
      reminder_hour: reminderHour,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Kolkata",
      user_agent: navigator.userAgent.slice(0, 300),
    },
    { onConflict: "endpoint" }
  );

  if (error) return { ok: false, reason: error.message };
  return { ok: true };
}

/** Update the daily reminder hour for this device. */
export async function updateReminderHour(reminderHour: number) {
  const reg = await navigator.serviceWorker.getRegistration() ?? await navigator.serviceWorker.ready;
  const sub = await reg?.pushManager.getSubscription();
  if (!sub) return;
  await supabase
    .from("push_subscriptions")
    .update({
      reminder_hour: reminderHour,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Kolkata",
    })
    .eq("endpoint", sub.endpoint);
}

/** Stop daily push reminders on this device. */
export async function disableDailyPush() {
  const reg = await navigator.serviceWorker.getRegistration() ?? await navigator.serviceWorker.ready;
  const sub = await reg?.pushManager.getSubscription();
  if (!sub) return;
  await supabase.from("push_subscriptions").delete().eq("endpoint", sub.endpoint);
  try {
    await sub.unsubscribe();
  } catch {
    /* ignore */
  }
}

/** Whether this device currently has an active saved subscription. */
export async function isDailyPushActive(): Promise<boolean> {
  if (!pushSupported() || Notification.permission !== "granted") return false;
  const reg = await navigator.serviceWorker.getRegistration() ?? await navigator.serviceWorker.ready;
  const sub = await reg?.pushManager.getSubscription();
  if (!sub) return false;
  const { data } = await supabase
    .from("push_subscriptions")
    .select("id")
    .eq("endpoint", sub.endpoint)
    .maybeSingle();
  return !!data;
}
