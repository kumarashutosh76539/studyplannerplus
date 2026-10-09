// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { buildPushMessage, deliverPush, isReminderDue, localParts } from "../../supabase/functions/send-streak-alerts/delivery";

describe("reliable streak delivery", () => {
  it("uses an absolute HTTPS notification destination", () => {
    expect(buildPushMessage("test-device", 2).message.webpush.fcm_options.link).toBe("https://studyplannerplus.app/today");
  });
  it("validates without sending notifications", () => {
    expect(buildPushMessage("test-device", 1, true).validate_only).toBe(true);
  });
  it("retries due devices later the same day but never before the reminder hour", () => {
    expect(isReminderDue(19, 18, null, "2026-10-09")).toBe(true);
    expect(isReminderDue(17, 18, null, "2026-10-09")).toBe(false);
    expect(isReminderDue(19, 18, "2026-10-09", "2026-10-09")).toBe(false);
  });
  it("evaluates the reminder in the device timezone", () => {
    expect(localParts("Asia/Kolkata", new Date("2026-10-09T13:29:00Z"))).toEqual({ today: "2026-10-09", yesterday: "2026-10-08", hour: 18 });
  });
  it("backs off and retries transient provider failures", async () => {
    const request = vi.fn().mockResolvedValueOnce(new Response("{}", { status: 503 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ name: "projects/test/messages/123" })));
    const wait = vi.fn().mockResolvedValue(undefined);
    expect(await deliverPush(buildPushMessage("test-device", 1), {}, request, wait)).toEqual({ status: "sent" });
    expect(request).toHaveBeenCalledTimes(2);
    expect(wait).toHaveBeenCalledWith(500);
  });
  it("does not treat a malformed payload as an expired token", async () => {
    const request = vi.fn().mockResolvedValue(new Response(JSON.stringify({ error: { status: "INVALID_ARGUMENT" } }), { status: 400 }));
    expect(await deliverPush(buildPushMessage("test-device", 1), {}, request)).toEqual({ status: "failed", httpStatus: 400, retryable: false });
    expect(request).toHaveBeenCalledTimes(1);
  });
  it("recognizes explicit unregistered-device errors", async () => {
    const request = vi.fn().mockResolvedValue(new Response(JSON.stringify({ error: { details: [{ errorCode: "UNREGISTERED" }] } }), { status: 404 }));
    expect(await deliverPush(buildPushMessage("test-device", 1), {}, request)).toEqual({ status: "unregistered" });
  });
  it("fails visibly after three transient failures", async () => {
    const request = vi.fn().mockResolvedValue(new Response("{}", { status: 429 }));
    expect(await deliverPush(buildPushMessage("test-device", 1), {}, request, async () => {})).toEqual({ status: "failed", httpStatus: 429, retryable: true });
    expect(request).toHaveBeenCalledTimes(3);
  });
});