import { initializeApp, getApps } from "firebase/app";
import { deleteToken, getMessaging, getToken, isSupported } from "firebase/messaging";
import { supabase } from "@/integrations/supabase/client";

const appId = import.meta.env.VITE_LOVABLE_CONNECTOR_FIREBASE_MESSAGING_APP_ID;
const firebaseConfig = {
  apiKey: import.meta.env.VITE_LOVABLE_CONNECTOR_FIREBASE_MESSAGING_WEB_API_KEY,
  projectId: import.meta.env.VITE_LOVABLE_CONNECTOR_FIREBASE_MESSAGING_PROJECT_ID,
  appId,
  messagingSenderId: appId?.split(":")[1] ?? "",
};
const vapidKey = import.meta.env.VITE_LOVABLE_CONNECTOR_FIREBASE_MESSAGING_VAPID_KEY;

export type FirebasePushResult =
  | { status: "registered" }
  | { status: "not-configured" | "unsupported" | "open-in-new-tab" | "denied" | "signed-out" | "failed" };

const configured = () =>
  Boolean(firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId && firebaseConfig.messagingSenderId && vapidKey);

export async function enableFirebaseStreakPush(reminderHour: number): Promise<FirebasePushResult> {
  if (!configured()) return { status: "not-configured" };
  if (!("Notification" in window) || !(await isSupported())) return { status: "unsupported" };
  if (window.top !== window.self) return { status: "open-in-new-tab" };

  const permission = Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
  if (permission !== "granted") return { status: "denied" };

  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { status: "signed-out" };

  try {
    const registration = await navigator.serviceWorker.ready;
    const app = getApps()[0] ?? initializeApp(firebaseConfig);
    const token = await getToken(getMessaging(app), { vapidKey, serviceWorkerRegistration: registration });
    if (!token) return { status: "failed" };

    const { error } = await supabase.from("firebase_push_tokens").upsert(
      {
        user_id: auth.user.id,
        token,
        enabled: true,
        streak_alert: true,
        reminder_hour: reminderHour,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Kolkata",
        user_agent: navigator.userAgent.slice(0, 300),
      },
      { onConflict: "token" },
    );
    return error ? { status: "failed" } : { status: "registered" };
  } catch (error) {
    console.error("Firebase push registration failed", error);
    return { status: "failed" };
  }
}

export async function disableFirebaseStreakPush() {
  if (!configured() || !(await isSupported())) return;
  const app = getApps()[0] ?? initializeApp(firebaseConfig);
  const messaging = getMessaging(app);
  const registration = await navigator.serviceWorker.ready;
  const token = await getToken(messaging, { vapidKey, serviceWorkerRegistration: registration }).catch(() => "");
  if (token) {
    await supabase.from("firebase_push_tokens").delete().eq("token", token);
    await deleteToken(messaging).catch(() => false);
  }
}

export async function isFirebaseStreakPushActive() {
  if (!configured() || !(await isSupported()) || Notification.permission !== "granted") return false;
  const app = getApps()[0] ?? initializeApp(firebaseConfig);
  const token = await getToken(getMessaging(app), {
    vapidKey,
    serviceWorkerRegistration: await navigator.serviceWorker.ready,
  }).catch(() => "");
  if (!token) return false;
  const { data } = await supabase
    .from("firebase_push_tokens")
    .select("id")
    .eq("token", token)
    .eq("enabled", true)
    .eq("streak_alert", true)
    .maybeSingle();
  return Boolean(data);
}

export async function updateFirebaseReminderHour(reminderHour: number) {
  if (!configured() || !(await isSupported()) || Notification.permission !== "granted") return;
  const app = getApps()[0] ?? initializeApp(firebaseConfig);
  const token = await getToken(getMessaging(app), {
    vapidKey,
    serviceWorkerRegistration: await navigator.serviceWorker.ready,
  }).catch(() => "");
  if (!token) return;
  await supabase.from("firebase_push_tokens").update({
    reminder_hour: reminderHour,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Kolkata",
  }).eq("token", token);
}