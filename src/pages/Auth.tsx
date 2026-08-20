import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import PasswordInput from "@/components/PasswordInput";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { useToast } from "@/hooks/use-toast";
import PasswordStrength from "@/components/PasswordStrength";
import { motion, AnimatePresence } from "framer-motion";
import { LogIn, UserPlus, Phone, ArrowLeft, Mail, Lock, User, ShieldCheck, Loader2, KeyRound, CheckCircle2 } from "lucide-react";

import { cn } from "@/lib/utils";
import { getPendingReferralCode, clearPendingReferralCode } from "@/lib/referral";
import Seo from "@/components/Seo";

type AuthView = "login" | "signup" | "forgot" | "otp" | "reset-otp" | "new-password";

const Auth = () => {
  const [view, setView] = useState<AuthView>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [dobDay, setDobDay] = useState("");
  const [dobMonth, setDobMonth] = useState("");
  const [dobYear, setDobYear] = useState("");
  const [loading, setLoading] = useState(false);
  const [otpValue, setOtpValue] = useState("");
  const [resendTimer, setResendTimer] = useState(0);
  // Reset password state
  const [resetOtpValue, setResetOtpValue] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const { toast } = useToast();
  const navigate = useNavigate();

  const startResendTimer = () => {
    setResendTimer(60);
    const interval = setInterval(() => {
      setResendTimer((prev) => {
        if (prev <= 1) { clearInterval(interval); return 0; }
        return prev - 1;
      });
    }, 1000);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      navigate("/dashboard");
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (phoneNumber && phoneNumber.length !== 10) {
      toast({ title: "Invalid phone number", description: "Please enter a valid 10-digit phone number.", variant: "destructive" });
      return;
    }
    setLoading(true);
    try {
      const dobFormatted = dobYear && dobMonth && dobDay ? `${dobYear}-${dobMonth.padStart(2, '0')}-${dobDay.padStart(2, '0')}` : null;
      const res = await supabase.functions.invoke("send-otp", {
        body: { email, password, fullName, phoneNumber: phoneNumber || null, dateOfBirth: dobFormatted },
      });
      if (res.error) throw new Error(res.error.message || "Failed to send OTP");
      if (res.data?.error) throw new Error(res.data.error);
      toast({ title: "OTP Sent! 📧", description: "Check your email for the 6-digit verification code." });
      setView("otp");
      startResendTimer();
    } catch (error: any) {
      const msg = error.message || "";
      if (msg.toLowerCase().includes("already exists")) {
        toast({ title: "Email Already Registered", description: "This email is already associated with an account. Please sign in or use forgot password.", variant: "destructive" });
      } else {
        toast({ title: "Error", description: msg, variant: "destructive" });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOTP = async () => {
    if (otpValue.length !== 6) return;
    setLoading(true);
    try {
      const referralCode = getPendingReferralCode();
      const res = await supabase.functions.invoke("verify-otp", { body: { email, otp: otpValue, referralCode } });
      if (res.error) throw new Error(res.error.message || "Verification failed");
      if (res.data?.error) throw new Error(res.data.error);
      const ref = res.data?.referral;
      if (ref?.success) {
        clearPendingReferralCode();
        toast({ title: "Account created! 🎉", description: "Welcome to StudyPlanner+! Your friend just earned bonus days for inviting you." });
      } else {
        toast({ title: "Account created! 🎉", description: "Welcome to StudyPlanner+! Signing you in..." });
      }
      const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
      if (signInError) throw signInError;
      navigate("/setup");
    } catch (error: any) {
      const msg = error.message || "";
      if (msg.toLowerCase().includes("invalid") || msg.toLowerCase().includes("expired")) {
        toast({ title: "Incorrect Code", description: "The code you entered doesn't match. Please check your email and try again." });
      } else {
        toast({ title: "Something went wrong", description: msg, variant: "destructive" });
      }
      setOtpValue("");
    } finally {
      setLoading(false);
    }
  };

  const handleResendOTP = async () => {
    if (resendTimer > 0) return;
    setLoading(true);
    try {
      const dobFormatted = dobYear && dobMonth && dobDay ? `${dobYear}-${dobMonth.padStart(2, '0')}-${dobDay.padStart(2, '0')}` : null;
      const res = await supabase.functions.invoke("send-otp", {
        body: { email, password, fullName, phoneNumber: phoneNumber || null, dateOfBirth: dobFormatted },
      });
      if (res.error) throw new Error(res.error.message || "Failed to resend OTP");
      if (res.data?.error) throw new Error(res.data.error);
      toast({ title: "OTP Resent! 📧" });
      startResendTimer();
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  // --- Forgot password OTP flow ---
  const handleSendResetOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) { toast({ title: "Enter your email", variant: "destructive" }); return; }
    setLoading(true);
    try {
      const res = await supabase.functions.invoke("send-reset-otp", { body: { email } });
      if (res.error) throw new Error(res.error.message || "Failed to send OTP");
      if (res.data?.error) throw new Error(res.data.error);
      toast({ title: "Reset Code Sent! 📧", description: "Check your email for the 6-digit code." });
      setView("reset-otp");
      startResendTimer();
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyResetOTP = async () => {
    if (resetOtpValue.length !== 6) return;
    setLoading(true);
    try {
      // Verify OTP server-side before allowing password change
      const res = await supabase.functions.invoke("verify-reset-otp", {
        body: { email, otp: resetOtpValue, action: "verify-only" },
      });
      if (res.error) throw new Error(res.error.message || "Verification failed");
      if (res.data?.error) throw new Error(res.data.error);
      setView("new-password");
    } catch (error: any) {
      const msg = error.message || "";
      if (msg.toLowerCase().includes("invalid") || msg.toLowerCase().includes("expired")) {
        toast({ title: "Incorrect Code", description: "The code you entered doesn't match. Please check your email and try again." });
      } else {
        toast({ title: "Something went wrong", description: msg, variant: "destructive" });
      }
      setResetOtpValue("");
    } finally {
      setLoading(false);
    }
  };

  const handleResendResetOTP = async () => {
    if (resendTimer > 0) return;
    setLoading(true);
    try {
      const res = await supabase.functions.invoke("send-reset-otp", { body: { email } });
      if (res.error) throw new Error(res.error.message || "Failed to resend OTP");
      if (res.data?.error) throw new Error(res.data.error);
      toast({ title: "Code Resent! 📧" });
      startResendTimer();
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleSetNewPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) { toast({ title: "Password must be at least 6 characters", variant: "destructive" }); return; }
    if (newPassword !== confirmPassword) { toast({ title: "Passwords don't match", variant: "destructive" }); return; }
    setLoading(true);
    try {
      const res = await supabase.functions.invoke("verify-reset-otp", {
        body: { email, otp: resetOtpValue, newPassword },
      });
      if (res.error) throw new Error(res.error.message || "Failed to reset password");
      if (res.data?.error) throw new Error(res.data.error);
      toast({ title: "Password Updated! 🔒", description: "You can now sign in with your new password." });
      setView("login");
      setResetOtpValue("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4 relative overflow-hidden">
      <Seo title={"Sign In or Create Account | StudyPlanner+"} description={"Log in or create your free StudyPlanner+ account to start an AI-powered study plan for your Indian competitive exam."} path={"/auth"} noindex />
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-[28rem] h-[28rem] rounded-full bg-primary/10 blur-3xl animate-pulse" style={{ animationDuration: "6s" }} />
        <div className="absolute -bottom-40 -left-40 w-[32rem] h-[32rem] rounded-full bg-secondary/10 blur-3xl animate-pulse" style={{ animationDuration: "8s" }} />
        <div className="absolute top-1/3 left-1/4 w-48 h-48 rounded-full bg-accent/8 blur-2xl" />
      </div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="w-full max-w-sm relative z-10">
        {/* Logo */}
        <div className="text-center mb-6">
          <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", bounce: 0.4, delay: 0.1 }} className="inline-flex items-center justify-center mb-3 relative">
            <div className="absolute inset-0 bg-gradient-to-br from-primary to-secondary blur-2xl opacity-40" />
            <img src="/pwa-192x192.png" alt="StudyPlanner+" className="relative h-16 w-16 rounded-2xl shadow-xl ring-1 ring-white/20" />
          </motion.div>
          <h1 className="text-2xl font-display font-black tracking-tight gradient-text">StudyPlanner+</h1>
          <p className="text-sm text-muted-foreground mt-1">Smart exam preparation, your way</p>
        </div>

        <Card className="border border-border/40 shadow-[0_24px_64px_-16px_rgba(15,23,42,0.18)] bg-card/85 backdrop-blur-2xl">
          <CardContent className="p-5 pt-5">
            <AnimatePresence mode="wait">
              {/* ===== SIGNUP OTP ===== */}
              {view === "otp" && (
                <motion.div key="otp" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                  <div className="text-center mb-5">
                    <div className="h-14 w-14 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-3">
                      <ShieldCheck className="h-7 w-7 text-primary" />
                    </div>
                    <h2 className="text-lg font-display font-bold">Verify Your Email</h2>
                    <p className="text-xs text-muted-foreground mt-1">Enter the 6-digit code sent to <span className="font-semibold text-foreground">{email}</span></p>
                  </div>
                  <div className="flex justify-center mb-5">
                    <InputOTP maxLength={6} value={otpValue} onChange={setOtpValue}>
                      <InputOTPGroup>
                        {[0,1,2,3,4,5].map(i => <InputOTPSlot key={i} index={i} />)}
                      </InputOTPGroup>
                    </InputOTP>
                  </div>
                  <Button onClick={handleVerifyOTP} disabled={otpValue.length !== 6 || loading} className="w-full h-11 gradient-primary font-bold text-sm mb-3">
                    {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <ShieldCheck className="h-4 w-4 mr-2 stroke-[2.5]" />}
                    Verify & Create Account
                  </Button>
                  <div className="text-center space-y-2">
                    <button onClick={handleResendOTP} disabled={resendTimer > 0 || loading} className={cn("text-xs transition-colors", resendTimer > 0 ? "text-muted-foreground cursor-not-allowed" : "text-primary hover:text-primary/80")}>
                      {resendTimer > 0 ? `Resend code in ${resendTimer}s` : "Resend code"}
                    </button>
                    <br />
                    <button onClick={() => { setView("signup"); setOtpValue(""); }} className="text-xs text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1 mx-auto">
                      <ArrowLeft className="h-3 w-3" /> Back to signup
                    </button>
                  </div>
                </motion.div>
              )}

              {/* ===== FORGOT PASSWORD: Enter Email ===== */}
              {view === "forgot" && (
                <motion.div key="forgot" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                  <form onSubmit={handleSendResetOTP} className="space-y-4">
                    <div className="text-center mb-2">
                      <Lock className="h-8 w-8 text-primary mx-auto mb-2" />
                      <h2 className="text-lg font-display font-bold">Reset Password</h2>
                      <p className="text-xs text-muted-foreground mt-1">We'll send a 6-digit code to verify your identity</p>
                    </div>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground stroke-[2.5]" />
                      <Input type="email" placeholder="your@email.com" value={email} onChange={(e) => setEmail(e.target.value)} required className="h-11 pl-10" />
                    </div>
                    <Button type="submit" className="w-full h-11 gradient-primary font-bold text-sm" disabled={loading}>
                      {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                      {loading ? "Sending..." : "Send Reset Code"}
                    </Button>
                    <button type="button" onClick={() => setView("login")} className="flex items-center gap-1 text-xs text-muted-foreground hover:text-primary transition-colors mx-auto">
                      <ArrowLeft className="h-3.5 w-3.5" /> Back to sign in
                    </button>
                  </form>
                </motion.div>
              )}

              {/* ===== FORGOT PASSWORD: Enter OTP ===== */}
              {view === "reset-otp" && (
                <motion.div key="reset-otp" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                  <div className="text-center mb-5">
                    <div className="h-14 w-14 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-3">
                      <KeyRound className="h-7 w-7 text-primary" />
                    </div>
                    <h2 className="text-lg font-display font-bold">Enter Reset Code</h2>
                    <p className="text-xs text-muted-foreground mt-1">Enter the 6-digit code sent to <span className="font-semibold text-foreground">{email}</span></p>
                  </div>
                  <div className="flex justify-center mb-5">
                    <InputOTP maxLength={6} value={resetOtpValue} onChange={setResetOtpValue}>
                      <InputOTPGroup>
                        {[0,1,2,3,4,5].map(i => <InputOTPSlot key={i} index={i} />)}
                      </InputOTPGroup>
                    </InputOTP>
                  </div>
                  <Button onClick={handleVerifyResetOTP} disabled={resetOtpValue.length !== 6} className="w-full h-11 gradient-primary font-bold text-sm mb-3">
                    <ShieldCheck className="h-4 w-4 mr-2 stroke-[2.5]" /> Verify Code
                  </Button>
                  <div className="text-center space-y-2">
                    <button onClick={handleResendResetOTP} disabled={resendTimer > 0 || loading} className={cn("text-xs transition-colors", resendTimer > 0 ? "text-muted-foreground cursor-not-allowed" : "text-primary hover:text-primary/80")}>
                      {resendTimer > 0 ? `Resend code in ${resendTimer}s` : "Resend code"}
                    </button>
                    <br />
                    <button onClick={() => { setView("forgot"); setResetOtpValue(""); }} className="text-xs text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1 mx-auto">
                      <ArrowLeft className="h-3 w-3" /> Change email
                    </button>
                  </div>
                </motion.div>
              )}

              {/* ===== FORGOT PASSWORD: Set New Password ===== */}
              {view === "new-password" && (
                <motion.div key="new-password" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                  <form onSubmit={handleSetNewPassword} className="space-y-4">
                    <div className="text-center mb-2">
                      <div className="h-14 w-14 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-3">
                        <CheckCircle2 className="h-7 w-7 text-primary" />
                      </div>
                      <h2 className="text-lg font-display font-bold">Set New Password</h2>
                      <p className="text-xs text-muted-foreground mt-1">Code verified! Now create your new password.</p>
                    </div>
                    <PasswordInput placeholder="New password (min 6 characters)" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required minLength={6} className="h-11" />
                    <PasswordInput placeholder="Confirm new password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required minLength={6} className="h-11" />
                    <Button type="submit" className="w-full h-11 gradient-primary font-bold text-sm" disabled={loading}>
                      {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <KeyRound className="h-4 w-4 mr-2 stroke-[2.5]" />}
                      Update Password
                    </Button>
                    <button type="button" onClick={() => setView("reset-otp")} className="flex items-center gap-1 text-xs text-muted-foreground hover:text-primary transition-colors mx-auto">
                      <ArrowLeft className="h-3.5 w-3.5" /> Back
                    </button>
                  </form>
                </motion.div>
              )}

              {/* ===== LOGIN / SIGNUP ===== */}
              {(view === "login" || view === "signup") && (
                <motion.div key="auth" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <div className="flex bg-muted/60 rounded-xl p-1 mb-5">
                    <button onClick={() => setView("login")} className={cn("flex-1 text-sm font-bold py-2.5 rounded-lg transition-all duration-200", view === "login" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}>
                      Sign In
                    </button>
                    <button onClick={() => setView("signup")} className={cn("flex-1 text-sm font-bold py-2.5 rounded-lg transition-all duration-200", view === "signup" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}>
                      Sign Up
                    </button>
                  </div>

                  <form onSubmit={view === "login" ? handleLogin : handleSignup} className="space-y-3.5">
                    {view === "signup" && (
                      <>
                        <div className="relative">
                          <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground stroke-[2.5]" />
                          <Input placeholder="Full name" value={fullName} onChange={(e) => setFullName(e.target.value)} required className="h-11 pl-10" />
                        </div>
                        <label className="text-xs text-muted-foreground ml-1 mb-0.5">Date of Birth</label>
                        <div className="flex gap-2">
                          <Select value={dobDay} onValueChange={setDobDay}>
                            <SelectTrigger className="h-11 flex-1">
                              <SelectValue placeholder="Day" />
                            </SelectTrigger>
                            <SelectContent>
                              {Array.from({ length: 31 }, (_, i) => (
                                <SelectItem key={i + 1} value={String(i + 1)}>{i + 1}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <Select value={dobMonth} onValueChange={setDobMonth}>
                            <SelectTrigger className="h-11 flex-[1.3]">
                              <SelectValue placeholder="Month" />
                            </SelectTrigger>
                            <SelectContent>
                              {["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"].map((m, i) => (
                                <SelectItem key={i + 1} value={String(i + 1)}>{m}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <Select value={dobYear} onValueChange={setDobYear}>
                            <SelectTrigger className="h-11 flex-1">
                              <SelectValue placeholder="Year" />
                            </SelectTrigger>
                            <SelectContent>
                              {Array.from({ length: new Date().getFullYear() - 1950 + 1 }, (_, i) => new Date().getFullYear() - i).map(y => (
                                <SelectItem key={y} value={String(y)}>{y}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="relative">
                          <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground stroke-[2.5]" />
                          <Input
                            placeholder="Phone number (optional, 10 digits)"
                            value={phoneNumber}
                            onChange={(e) => {
                              const val = e.target.value.replace(/\D/g, "").slice(0, 10);
                              setPhoneNumber(val);
                            }}
                            className="h-11 pl-10"
                            type="tel"
                            pattern="[0-9]{10}"
                            maxLength={10}
                          />
                          {phoneNumber && phoneNumber.length > 0 && phoneNumber.length !== 10 && (
                            <p className="text-[10px] text-destructive mt-0.5 ml-1">Enter a valid 10-digit phone number</p>
                          )}
                        </div>
                      </>
                    )}
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground stroke-[2.5]" />
                      <Input type="email" placeholder="Email address" value={email} onChange={(e) => setEmail(e.target.value)} required className="h-11 pl-10" />
                    </div>
                    <PasswordInput placeholder="Password (min 8 characters)" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} className="h-11" />
                    {view === "signup" && <PasswordStrength password={password} />}
                    {view === "login" && (
                      <div className="text-right -mt-1">
                        <button type="button" onClick={() => setView("forgot")} className="text-xs text-primary hover:text-primary/80 transition-colors font-medium">Forgot password?</button>
                      </div>
                    )}
                    <Button type="submit" className="w-full text-sm font-bold h-12 gradient-primary mt-1" disabled={loading}>
                      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : view === "login" ? <><LogIn className="mr-2 h-4 w-4 stroke-[2.5]" /> Sign In</> : <><UserPlus className="mr-2 h-4 w-4 stroke-[2.5]" /> Create Account</>}
                    </Button>
                  </form>
                </motion.div>
              )}
            </AnimatePresence>
          </CardContent>
        </Card>

        <p className="text-center text-[11px] text-muted-foreground mt-4">
          By continuing, you agree to our{" "}
          <Link to="/terms" className="text-primary hover:underline">Terms</Link> &{" "}
          <Link to="/privacy-policy" className="text-primary hover:underline">Privacy Policy</Link>
        </p>
      </motion.div>
    </div>
  );
};

export default Auth;
