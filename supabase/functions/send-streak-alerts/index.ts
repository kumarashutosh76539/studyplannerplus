import { createClient } from "npm:@supabase/supabase-js@2.97.0";
import { corsHeaders } from "npm:@supabase/supabase-js@2.97.0/cors";
import { z } from "npm:zod@3.25.76";
import { buildPushMessage, deliverPush, isReminderDue, localParts } from "./delivery.ts";

const inputSchema = z.object({
  action: z.enum(["send", "configure", "validate"]).default("send"),
}).strict();
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { ...corsHeaders, "Content-Type": "application/json" },
});

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ ok: false, error: "Method not allowed" }, 405);
  try {
    const backendUrl = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const cronSecret = Deno.env.get("STREAK_CRON_SECRET");
    if (!backendUrl || !serviceKey || !cronSecret) return json({ ok: false, error: "Push service is not configured" }, 503);
    const admin = createClient(backendUrl, serviceKey, { auth: { persistSession: false } });
    const scheduled = req.headers.get("x-streak-cron-secret") === cronSecret;
    if (!scheduled) {
      const authorization = req.headers.get("Authorization") ?? "";
      const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
      if (!token) return json({ ok: false, error: "Unauthorized" }, 401);
      const { data, error } = await admin.auth.getUser(token);
      if (error || !data.user) return json({ ok: false, error: "Unauthorized" }, 401);
      const role = await admin.rpc("has_role", { _user_id: data.user.id, _role: "admin" });
      if (role.error || role.data !== true) return json({ ok: false, error: "Admin access required" }, 403);
    }
    const text = await req.text();
    let body: unknown;
    try { body = text ? JSON.parse(text) : {}; } catch { return json({ ok: false, error: "Invalid JSON" }, 400); }
    const parsed = inputSchema.safeParse(body);
    if (!parsed.success) return json({ ok: false, error: "Invalid reminder request" }, 400);
    const action = parsed.data.action;
    if (action === "configure") {
      const { error } = await admin.rpc("configure_streak_schedule", {
        _url: `${backendUrl}/functions/v1/send-streak-alerts`, _secret: cronSecret,
      });
      if (error) throw new Error("Could not configure the reminder schedule");
      return json({ ok: true, configured: true, cadence: "hourly" });
    }
    const lovableKey = Deno.env.get("LOVABLE_API_KEY");
    const firebaseKey = Deno.env.get("FIREBASE_MESSAGING_API_KEY");
    if (!lovableKey || !firebaseKey) return json({ ok: false, error: "Firebase connection is not configured" }, 503);
    const headers = { Authorization: `Bearer ${lovableKey}`, "X-Connection-Api-Key": firebaseKey, "Content-Type": "application/json" };
    let sent = 0, skipped = 0, removed = 0, failed = 0, validated = 0, persistenceFailed = 0;
    const deliveryErrors: Record<string, number> = {};
    const notifiedUsers = new Set<string>();
    // Page through all registered devices rather than silently stopping at the API row limit.
    for (let offset = 0; ; offset += 100) {
      const { data: devices, error } = await admin.from("firebase_push_tokens")
        .select("id,user_id,token,reminder_hour,timezone,last_streak_sent_date")
        .eq("enabled", true).eq("streak_alert", true).order("id").range(offset, offset + 99);
      if (error) throw new Error("Could not read reminder devices");
      for (const device of devices ?? []) {
        try {
          const local = localParts(device.timezone);
          const validateOnly = action === "validate";
          if (!validateOnly && !isReminderDue(local.hour, device.reminder_hour, device.last_streak_sent_date, local.today)) {
            skipped++; continue;
          }
          let pending = 1;
          if (!validateOnly) {
            const [yesterday, today] = await Promise.all([
              admin.from("daily_tasks").select("status").eq("user_id", device.user_id).eq("task_date", local.yesterday),
              admin.from("daily_tasks").select("status").eq("user_id", device.user_id).eq("task_date", local.today),
            ]);
            if (yesterday.error || today.error) throw new Error("Could not read study progress");
            pending = (today.data ?? []).filter((task) => task.status !== "completed").length;
            if (!yesterday.data?.length || !yesterday.data.every((task) => task.status === "completed") || pending === 0) {
              // Do not mark a skipped device as sent: its study progress may change later today.
              skipped++; continue;
            }
          }
          const result = await deliverPush(buildPushMessage(device.token, pending, validateOnly), headers);
          if (result.status === "unregistered") {
            if (validateOnly) {
              failed++;
              deliveryErrors.UNREGISTERED = (deliveryErrors.UNREGISTERED ?? 0) + 1;
              console.error("Streak validation: registered device token has expired; re-enable Streak Alerts on that device");
              continue;
            }
            // Disable instead of deleting so pagination remains stable during this run.
            const update = await admin.from("firebase_push_tokens").update({ enabled: false }).eq("id", device.id);
            if (update.error) throw new Error("Could not disable expired device");
            removed++; continue;
          }
          if (result.status === "failed") {
            failed++;
            const code = `HTTP_${result.httpStatus}`;
            deliveryErrors[code] = (deliveryErrors[code] ?? 0) + 1;
            console.error("Streak delivery failed", { httpStatus: result.httpStatus, retryable: result.retryable });
            continue;
          }
          if (validateOnly) { validated++; continue; }
          sent++;
          const update = await admin.from("firebase_push_tokens").update({ last_streak_sent_date: local.today }).eq("id", device.id);
          if (update.error) { persistenceFailed++; console.error("Could not persist streak delivery receipt"); }
          if (!notifiedUsers.has(device.user_id)) {
            notifiedUsers.add(device.user_id);
            const insert = await admin.from("notifications").insert({
              user_id: device.user_id, title: "🔥 Your study streak is at risk",
              message: `You have ${pending} topic${pending === 1 ? "" : "s"} left today.`, type: "warning",
            });
            if (insert.error) { persistenceFailed++; console.error("Could not save in-app streak reminder"); }
          }
        } catch {
          failed++; console.error("Streak device processing failed");
        }
      }
      if (!devices || devices.length < 100) break;
    }
    const result = { ok: failed === 0 && persistenceFailed === 0, sent, skipped, removed, failed, validated, persistenceFailed, deliveryErrors };
    console.log("Streak reminder summary", result);
    return json(result, result.ok ? 200 : 503);
  } catch {
    console.error("Streak reminder processing failed");
    return json({ ok: false, error: "Could not process streak reminders; the next scheduled run will retry." }, 503);
  }
});