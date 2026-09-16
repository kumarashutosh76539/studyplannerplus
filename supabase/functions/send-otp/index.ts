import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { firstValidationError, RegistrationSchema } from "../_shared/registrationValidation.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const jsonResponse = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const parsed = RegistrationSchema.safeParse(await req.json());
    if (!parsed.success) {
      return jsonResponse({ error: firstValidationError(parsed.error), code: "INVALID_REGISTRATION" });
    }
    const { email, fullName, password } = parsed.data;

    const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
    if (!RESEND_API_KEY) {
      return jsonResponse({ error: "Email service not configured. Please contact support." });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !supabaseServiceKey) {
      return jsonResponse({ error: "Registration is temporarily unavailable. Please try again later." });
    }
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Check if email already registered
    const { data: existingUsers } = await supabase.auth.admin.listUsers();
    const normalizedEmail = email.toLowerCase();
    const exists = existingUsers?.users?.some((u: any) => u.email?.toLowerCase() === normalizedEmail);
    if (exists) {
      return jsonResponse({ error: "An account with this email already exists" });
    }

    // Generate 6-digit OTP
    const otp = String(Math.floor(100000 + Math.random() * 900000));
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    const passwordHash = password;

    // Delete old OTPs for this email
    await supabase.from("email_otps").delete().eq("email", normalizedEmail);

    // Store OTP
    const { error: insertError } = await supabase.from("email_otps").insert({
      email: normalizedEmail,
      otp_code: otp,
      full_name: fullName || null,
      password_hash: passwordHash,
      expires_at: expiresAt.toISOString(),
    });

    if (insertError) {
      console.error("OTP insert error:", insertError);
      return jsonResponse({ error: "Failed to generate OTP. Please try again." });
    }

    // Send OTP email via Resend
    const safeFullName = fullName
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
    const emailHtml = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f8fafc;font-family:'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f8fafc;padding:40px 0;">
    <tr><td align="center">
      <table width="420" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:16px;box-shadow:0 4px 24px rgba(0,0,0,0.06);overflow:hidden;">
        <tr><td style="background:linear-gradient(135deg,#4f46e5,#7c3aed);padding:32px 24px;text-align:center;">
          <img src="https://studyplannerplus.lovable.app/pwa-192x192.png" width="56" height="56" style="border-radius:14px;margin-bottom:12px;" alt="StudyPlanner+" />
          <h1 style="margin:0;font-size:22px;font-weight:800;color:#ffffff;letter-spacing:-0.5px;">StudyPlanner+</h1>
          <p style="margin:4px 0 0;font-size:13px;color:rgba(255,255,255,0.85);">Smart exam preparation, powered by AI</p>
        </td></tr>
        <tr><td style="padding:32px 28px;">
          <h2 style="margin:0 0 8px;font-size:18px;font-weight:700;color:#1a1a2e;">Verify your email</h2>
          <p style="margin:0 0 24px;font-size:14px;color:#64748b;line-height:1.5;">
            Hi ${safeFullName}! Use the code below to complete your registration. This code expires in <strong>10 minutes</strong>.
          </p>
          <div style="background:#f1f5f9;border:2px dashed #4f46e5;border-radius:12px;padding:20px;text-align:center;margin-bottom:24px;">
            <p style="margin:0 0 6px;font-size:12px;color:#64748b;text-transform:uppercase;letter-spacing:1.5px;font-weight:600;">Verification Code</p>
            <p style="margin:0;font-size:36px;font-weight:800;color:#4f46e5;letter-spacing:8px;font-family:'Courier New',monospace;">${otp}</p>
          </div>
          <p style="margin:0;font-size:12px;color:#94a3b8;line-height:1.5;">If you didn't request this code, you can safely ignore this email.</p>
        </td></tr>
        <tr><td style="padding:16px 28px 24px;border-top:1px solid #f1f5f9;text-align:center;">
          <p style="margin:0;font-size:11px;color:#94a3b8;">© ${new Date().getFullYear()} StudyPlanner+ · All rights reserved</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

    const resendRes = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${RESEND_API_KEY}`,
      },
      body: JSON.stringify({
        from: "StudyPlanner+ <noreply@studyplannerplus.online>",
        to: [normalizedEmail],
        subject: `${otp} — Your StudyPlanner+ Verification Code`,
        html: emailHtml,
      }),
    });

    if (!resendRes.ok) {
      const err = await resendRes.text();
      console.error("Resend error:", err);
      // Return 200 with error so client gets the message instead of generic "non-2xx"
      return jsonResponse({ error: "Failed to send verification email. The email service may be restricted. Please try again or contact support." });
    }

    return jsonResponse({ success: true, message: "OTP sent" });
  } catch (err) {
    console.error("Send OTP error:", err);
    return jsonResponse({ error: "Something went wrong. Please try again." });
  }
});
