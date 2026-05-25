import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { email, otp, referralCode } = await req.json();

    if (!email || !otp) {
      return new Response(JSON.stringify({ error: "Email and OTP required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");

    // Fetch OTP record
    const { data: otpRecord, error: fetchError } = await supabase
      .from("email_otps")
      .select("*")
      .eq("email", email)
      .eq("otp_code", otp)
      .eq("verified", false)
      .single();

    if (fetchError || !otpRecord) {
      return new Response(JSON.stringify({ error: "Invalid or expired OTP code" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Check expiry
    if (new Date(otpRecord.expires_at) < new Date()) {
      await supabase.from("email_otps").delete().eq("id", otpRecord.id);
      return new Response(JSON.stringify({ error: "OTP has expired. Please request a new one." }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Create the actual Supabase user using admin API
    const { data: authData, error: signUpError } = await supabase.auth.admin.createUser({
      email,
      password: otpRecord.password_hash, // We need original password
      email_confirm: true,
      user_metadata: {
        full_name: otpRecord.full_name || "",
        phone_number: otpRecord.phone_number || null,
        date_of_birth: otpRecord.date_of_birth || null,
      },
    });

    if (signUpError) {
      console.error("User creation error:", signUpError);
      return new Response(JSON.stringify({ error: signUpError.message }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Mark OTP as verified and delete
    await supabase.from("email_otps").delete().eq("id", otpRecord.id);

    // Claim referral if present
    let referralResult: any = null;
    if (referralCode && authData?.user?.id) {
      const { data: rData, error: rErr } = await supabase.rpc("claim_referral_by_code", {
        _code: String(referralCode).toLowerCase().trim(),
        _new_user_id: authData.user.id,
      });
      if (rErr) console.error("Referral claim error:", rErr);
      else referralResult = rData;
    }


    // Send welcome email
    if (RESEND_API_KEY) {
      const welcomeHtml = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f8fafc;font-family:'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f8fafc;padding:40px 0;">
    <tr><td align="center">
      <table width="420" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:16px;box-shadow:0 4px 24px rgba(0,0,0,0.06);overflow:hidden;">
        <!-- Header -->
        <tr><td style="background:linear-gradient(135deg,#4f46e5,#7c3aed);padding:32px 24px;text-align:center;">
          <img src="https://studyplannerplus.lovable.app/pwa-192x192.png" width="56" height="56" style="border-radius:14px;margin-bottom:12px;" alt="StudyPlanner+" />
          <h1 style="margin:0;font-size:22px;font-weight:800;color:#ffffff;letter-spacing:-0.5px;">StudyPlanner+</h1>
        </td></tr>
        <!-- Body -->
        <tr><td style="padding:32px 28px;">
          <div style="text-align:center;margin-bottom:20px;">
            <span style="font-size:48px;">🎉</span>
          </div>
          <h2 style="margin:0 0 8px;font-size:20px;font-weight:700;color:#1a1a2e;text-align:center;">Welcome to StudyPlanner+!</h2>
          <p style="margin:0 0 24px;font-size:14px;color:#64748b;line-height:1.6;text-align:center;">
            Your account has been created successfully. You're all set to start your exam preparation journey!
          </p>
          <!-- User Details -->
          <div style="background:#f8fafc;border-radius:12px;padding:20px;margin-bottom:24px;">
            <p style="margin:0 0 4px;font-size:11px;color:#94a3b8;text-transform:uppercase;letter-spacing:1px;font-weight:600;">Account Details</p>
            <table width="100%" cellpadding="0" cellspacing="0" style="margin-top:12px;">
              ${otpRecord.full_name ? `<tr><td style="padding:6px 0;font-size:13px;color:#94a3b8;width:80px;">Name</td><td style="padding:6px 0;font-size:13px;color:#1a1a2e;font-weight:600;">${otpRecord.full_name}</td></tr>` : ""}
              <tr><td style="padding:6px 0;font-size:13px;color:#94a3b8;width:80px;">Email</td><td style="padding:6px 0;font-size:13px;color:#1a1a2e;font-weight:600;">${email}</td></tr>
              ${otpRecord.phone_number ? `<tr><td style="padding:6px 0;font-size:13px;color:#94a3b8;width:80px;">Phone</td><td style="padding:6px 0;font-size:13px;color:#1a1a2e;font-weight:600;">${otpRecord.phone_number}</td></tr>` : ""}
              ${otpRecord.date_of_birth ? `<tr><td style="padding:6px 0;font-size:13px;color:#94a3b8;width:80px;">DOB</td><td style="padding:6px 0;font-size:13px;color:#1a1a2e;font-weight:600;">${otpRecord.date_of_birth}</td></tr>` : ""}
            </table>
          </div>
          <!-- CTA -->
          <div style="text-align:center;">
            <a href="https://studyplannerplus.lovable.app/auth" style="display:inline-block;background:linear-gradient(135deg,#4f46e5,#7c3aed);color:#ffffff;text-decoration:none;padding:14px 32px;border-radius:10px;font-size:14px;font-weight:700;letter-spacing:0.3px;">
              Start Studying →
            </a>
          </div>
        </td></tr>
        <!-- Footer -->
        <tr><td style="padding:16px 28px 24px;border-top:1px solid #f1f5f9;text-align:center;">
          <p style="margin:0;font-size:11px;color:#94a3b8;">© ${new Date().getFullYear()} StudyPlanner+ · All rights reserved</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

      await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${RESEND_API_KEY}`,
        },
        body: JSON.stringify({
          from: "StudyPlanner+ <onboarding@resend.dev>",
          to: [email],
          subject: "Welcome to StudyPlanner+! 🎉 Your account is ready",
          html: welcomeHtml,
        }),
      });
    }

    return new Response(JSON.stringify({ success: true, message: "Account created successfully", referral: referralResult }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("Verify OTP error:", err);
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
