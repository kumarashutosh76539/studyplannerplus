export function localParts(timezone: string, now = new Date()) {
  let parts: Record<string, string>;
  try {
    parts = Object.fromEntries(new Intl.DateTimeFormat("en-CA", {
      timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", hourCycle: "h23",
    }).formatToParts(now).map((part) => [part.type, part.value]));
  } catch {
    return localParts("Asia/Kolkata", now);
  }
  const today = `${parts.year}-${parts.month}-${parts.day}`;
  const yesterday = new Date(`${today}T12:00:00Z`);
  yesterday.setUTCDate(yesterday.getUTCDate() - 1);
  return { today, yesterday: yesterday.toISOString().slice(0, 10), hour: Number(parts.hour) };
}

export function isReminderDue(hour: number, reminderHour: number, lastSent: string | null, today: string) {
  // Keep failed sends eligible on subsequent hourly runs, until local midnight.
  return hour >= reminderHour && lastSent !== today;
}

export function buildPushMessage(token: string, pending: number, validateOnly = false) {
  return {
    validate_only: validateOnly,
    message: {
      token,
      notification: {
        title: "🔥 Your study streak is at risk",
        body: `You have ${pending} topic${pending === 1 ? "" : "s"} left today. Finish them to protect your streak.`,
      },
      data: { url: "/today", tag: "streak-alert" },
      webpush: {
        headers: { TTL: "3600", Urgency: "high" },
        fcm_options: { link: "https://studyplannerplus.app/today" },
      },
    },
  };
}

export async function deliverPush(
  payload: ReturnType<typeof buildPushMessage>,
  headers: Record<string, string>,
  request: typeof fetch = fetch,
  wait: (ms: number) => Promise<void> = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    try {
      const response = await request("https://connector-gateway.lovable.dev/firebase_messaging/v1/projects/_/messages:send", {
        method: "POST", headers, body: JSON.stringify(payload), signal: controller.signal,
      });
      const text = await response.text();
      let body: { name?: string; error?: { details?: { errorCode?: string }[] } } = {};
      try { body = JSON.parse(text); } catch { /* fail closed on malformed responses */ }
      if (response.ok && body.name) return { status: "sent" as const };
      const codes = body.error?.details?.map((detail) => detail.errorCode) ?? [];
      // Generic INVALID_ARGUMENT can mean a bad payload; never delete a token for that.
      if (codes.includes("UNREGISTERED")) return { status: "unregistered" as const };
      const retryable = response.status === 429 || response.status >= 500;
      if (retryable && attempt < 2) {
        await wait(500 * 2 ** attempt);
        continue;
      }
      return { status: "failed" as const, httpStatus: response.status, retryable };
    } catch {
      if (attempt < 2) { await wait(500 * 2 ** attempt); continue; }
      return { status: "failed" as const, httpStatus: 0, retryable: true };
    } finally {
      clearTimeout(timeout);
    }
  }
  return { status: "failed" as const, httpStatus: 0, retryable: true };
}