import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const jsonResponse = (body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), {
    status: 200,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { email, otp, newPassword, action } = await req.json();

    if (!email || !otp) {
      return jsonResponse({ error: "Email and OTP are required" });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { data: otpRecord, error: fetchError } = await supabase
      .from("email_otps")
      .select("*")
      .eq("email", email)
      .eq("otp_code", otp)
      .eq("verified", false)
      .single();

    if (fetchError || !otpRecord) {
      return jsonResponse({ error: "Invalid or expired OTP code" });
    }

    if (new Date(otpRecord.expires_at) < new Date()) {
      await supabase.from("email_otps").delete().eq("id", otpRecord.id);
      return jsonResponse({ error: "OTP has expired. Please request a new one." });
    }

    if (action === "verify-only") {
      return jsonResponse({ success: true, message: "OTP verified" });
    }

    if (!newPassword) {
      return jsonResponse({ error: "New password is required" });
    }

    if (newPassword.length < 6) {
      return jsonResponse({ error: "Password must be at least 6 characters" });
    }

    const { data: users } = await supabase.auth.admin.listUsers();
    const user = users?.users?.find((u: any) => u.email === email);

    if (!user) {
      return jsonResponse({ error: "Account not found" });
    }

    const { error: updateError } = await supabase.auth.admin.updateUserById(user.id, {
      password: newPassword,
    });

    if (updateError) {
      console.error("Password update error:", updateError);
      return jsonResponse({ error: "Failed to update password. Please try again." });
    }

    await supabase.from("email_otps").delete().eq("id", otpRecord.id);

    return jsonResponse({ success: true, message: "Password updated successfully" });
  } catch (err) {
    console.error("Verify reset OTP error:", err);
    return jsonResponse({ error: "Something went wrong. Please try again." });
  }
});
