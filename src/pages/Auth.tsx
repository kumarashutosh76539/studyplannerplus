import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import PasswordInput from "@/components/PasswordInput";
import { Card, CardContent } from "@/components/ui/card";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { useToast } from "@/hooks/use-toast";
import { motion, AnimatePresence } from "framer-motion";
import { LogIn, UserPlus, CalendarIcon, Phone, ArrowLeft, Mail, Lock, User, ShieldCheck, Loader2 } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

type AuthView = "login" | "signup" | "forgot" | "otp";

const Auth = () => {
  const [view, setView] = useState<AuthView>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [dob, setDob] = useState<Date>();
  const [loading, setLoading] = useState(false);
  const [otpValue, setOtpValue] = useState("");
  const [resendTimer, setResendTimer] = useState(0);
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
    setLoading(true);
    try {
      const res = await supabase.functions.invoke("send-otp", {
        body: {
          email,
          password,
          fullName,
          phoneNumber: phoneNumber || null,
          dateOfBirth: dob ? format(dob, "yyyy-MM-dd") : null,
        },
      });
      if (res.error) throw new Error(res.error.message || "Failed to send OTP");
      if (res.data?.error) throw new Error(res.data.error);

      toast({ title: "OTP Sent! 📧", description: "Check your email for the 6-digit verification code." });
      setView("otp");
      startResendTimer();
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOTP = async () => {
    if (otpValue.length !== 6) return;
    setLoading(true);
    try {
      const res = await supabase.functions.invoke("verify-otp", {
        body: { email, otp: otpValue },
      });
      if (res.error) throw new Error(res.error.message || "Verification failed");
      if (res.data?.error) throw new Error(res.data.error);

      toast({ title: "Account created! 🎉", description: "Welcome to StudyPlanner+! Signing you in..." });

      // Sign in the user
      const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
      if (signInError) throw signInError;

      navigate("/setup");
    } catch (error: any) {
      toast({ title: "Verification Failed", description: error.message, variant: "destructive" });
      setOtpValue("");
    } finally {
      setLoading(false);
    }
  };

  const handleResendOTP = async () => {
    if (resendTimer > 0) return;
    setLoading(true);
    try {
      const res = await supabase.functions.invoke("send-otp", {
        body: {
          email,
          password,
          fullName,
          phoneNumber: phoneNumber || null,
          dateOfBirth: dob ? format(dob, "yyyy-MM-dd") : null,
        },
      });
      if (res.error) throw new Error(res.error.message || "Failed to resend OTP");
      if (res.data?.error) throw new Error(res.data.error);

      toast({ title: "OTP Resent! 📧", description: "Check your email for the new code." });
      startResendTimer();
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      toast({ title: "Enter your email", variant: "destructive" });
      return;
    }
    setLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) throw error;
      toast({ title: "Reset link sent! 📧", description: "Check your email inbox for the password reset link." });
      setView("login");
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4 relative overflow-hidden">
      {/* Background decorations */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-32 -right-32 w-64 h-64 rounded-full bg-primary/5 blur-3xl" />
        <div className="absolute -bottom-32 -left-32 w-80 h-80 rounded-full bg-accent/5 blur-3xl" />
        <div className="absolute top-1/4 left-1/4 w-40 h-40 rounded-full bg-secondary/5 blur-2xl" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-sm relative z-10"
      >
        {/* Logo & Branding */}
        <div className="text-center mb-6">
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", bounce: 0.4, delay: 0.1 }}
            className="inline-flex items-center justify-center mb-3"
          >
            <img src="/pwa-192x192.png" alt="StudyPlanner+" className="h-16 w-16 rounded-2xl shadow-lg" />
          </motion.div>
          <h1 className="text-2xl font-display font-black tracking-tight text-foreground">StudyPlanner+</h1>
          <p className="text-sm text-muted-foreground mt-1">Smart exam preparation, powered by AI</p>
        </div>

        {/* Auth Card */}
        <Card className="border border-border/50 shadow-xl bg-card/80 backdrop-blur-sm">
          <CardContent className="p-5 pt-5">
            <AnimatePresence mode="wait">
              {/* OTP Verification Screen */}
              {view === "otp" && (
                <motion.div key="otp" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                  <div className="text-center mb-5">
                    <div className="h-14 w-14 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-3">
                      <ShieldCheck className="h-7 w-7 text-primary" />
                    </div>
                    <h2 className="text-lg font-display font-bold">Verify Your Email</h2>
                    <p className="text-xs text-muted-foreground mt-1">
                      Enter the 6-digit code sent to <span className="font-semibold text-foreground">{email}</span>
                    </p>
                  </div>

                  <div className="flex justify-center mb-5">
                    <InputOTP maxLength={6} value={otpValue} onChange={setOtpValue}>
                      <InputOTPGroup>
                        <InputOTPSlot index={0} />
                        <InputOTPSlot index={1} />
                        <InputOTPSlot index={2} />
                        <InputOTPSlot index={3} />
                        <InputOTPSlot index={4} />
                        <InputOTPSlot index={5} />
                      </InputOTPGroup>
                    </InputOTP>
                  </div>

                  <Button
                    onClick={handleVerifyOTP}
                    disabled={otpValue.length !== 6 || loading}
                    className="w-full h-11 gradient-primary font-bold text-sm mb-3"
                  >
                    {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <ShieldCheck className="h-4 w-4 mr-2 stroke-[2.5]" />}
                    Verify & Create Account
                  </Button>

                  <div className="text-center space-y-2">
                    <button
                      onClick={handleResendOTP}
                      disabled={resendTimer > 0 || loading}
                      className={cn(
                        "text-xs transition-colors",
                        resendTimer > 0 ? "text-muted-foreground cursor-not-allowed" : "text-primary hover:text-primary/80"
                      )}
                    >
                      {resendTimer > 0 ? `Resend code in ${resendTimer}s` : "Resend code"}
                    </button>
                    <br />
                    <button
                      onClick={() => { setView("signup"); setOtpValue(""); }}
                      className="text-xs text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1 mx-auto"
                    >
                      <ArrowLeft className="h-3 w-3" /> Back to signup
                    </button>
                  </div>
                </motion.div>
              )}

              {/* Forgot Password */}
              {view === "forgot" && (
                <motion.div key="forgot" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                  <form onSubmit={handleForgotPassword} className="space-y-4">
                    <div className="text-center mb-2">
                      <Lock className="h-8 w-8 text-primary mx-auto mb-2" />
                      <h2 className="text-lg font-display font-bold">Reset Password</h2>
                      <p className="text-xs text-muted-foreground mt-1">We'll send a reset link to your email</p>
                    </div>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input type="email" placeholder="your@email.com" value={email} onChange={(e) => setEmail(e.target.value)} required className="h-11 pl-10" />
                    </div>
                    <Button type="submit" className="w-full h-11 gradient-primary font-bold text-sm" disabled={loading}>
                      {loading ? "Sending..." : "Send Reset Link"}
                    </Button>
                    <button type="button" onClick={() => setView("login")} className="flex items-center gap-1 text-xs text-muted-foreground hover:text-primary transition-colors mx-auto">
                      <ArrowLeft className="h-3.5 w-3.5" /> Back to sign in
                    </button>
                  </form>
                </motion.div>
              )}

              {/* Login / Signup */}
              {(view === "login" || view === "signup") && (
                <motion.div key="auth" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  {/* Tab Switcher */}
                  <div className="flex bg-muted/60 rounded-xl p-1 mb-5">
                    <button
                      onClick={() => setView("login")}
                      className={cn(
                        "flex-1 text-sm font-bold py-2.5 rounded-lg transition-all duration-200",
                        view === "login"
                          ? "bg-card text-foreground shadow-sm"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      Sign In
                    </button>
                    <button
                      onClick={() => setView("signup")}
                      className={cn(
                        "flex-1 text-sm font-bold py-2.5 rounded-lg transition-all duration-200",
                        view === "signup"
                          ? "bg-card text-foreground shadow-sm"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      Sign Up
                    </button>
                  </div>

                  <form onSubmit={view === "login" ? handleLogin : handleSignup} className="space-y-3.5">
                    {view === "signup" && (
                      <>
                        <div className="relative">
                          <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input placeholder="Full name" value={fullName} onChange={(e) => setFullName(e.target.value)} required className="h-11 pl-10" />
                        </div>
                        <div>
                          <Popover>
                            <PopoverTrigger asChild>
                              <Button variant="outline" className={cn("w-full h-11 justify-start text-left text-sm font-normal", !dob && "text-muted-foreground")}>
                                <CalendarIcon className="mr-2 h-4 w-4 text-muted-foreground" />
                                {dob ? format(dob, "PPP") : "Date of birth"}
                              </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0" align="start">
                              <Calendar mode="single" selected={dob} onSelect={setDob} disabled={(date) => date > new Date() || date < new Date("1950-01-01")} initialFocus className="p-3 pointer-events-auto" captionLayout="dropdown-buttons" fromYear={1950} toYear={new Date().getFullYear()} />
                            </PopoverContent>
                          </Popover>
                        </div>
                        <div className="relative">
                          <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input placeholder="Phone number (optional)" value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} className="h-11 pl-10" type="tel" />
                        </div>
                      </>
                    )}
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input type="email" placeholder="Email address" value={email} onChange={(e) => setEmail(e.target.value)} required className="h-11 pl-10" />
                    </div>
                    <div>
                      <PasswordInput placeholder="Password (min 6 characters)" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} className="h-11" />
                    </div>
                    {view === "login" && (
                      <div className="text-right -mt-1">
                        <button type="button" onClick={() => setView("forgot")} className="text-xs text-primary hover:text-primary/80 transition-colors font-medium">
                          Forgot password?
                        </button>
                      </div>
                    )}
                    <Button type="submit" className="w-full text-sm font-bold h-12 gradient-primary mt-1" disabled={loading}>
                      {loading ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : view === "login" ? (
                        <><LogIn className="mr-2 h-4 w-4 stroke-[2.5]" /> Sign In</>
                      ) : (
                        <><UserPlus className="mr-2 h-4 w-4 stroke-[2.5]" /> Create Account</>
                      )}
                    </Button>
                  </form>
                </motion.div>
              )}
            </AnimatePresence>
          </CardContent>
        </Card>

        {/* Footer */}
        <p className="text-center text-[11px] text-muted-foreground mt-4">
          By continuing, you agree to our{" "}
          <a href="/terms" className="text-primary hover:underline">Terms</a> &{" "}
          <a href="/privacy-policy" className="text-primary hover:underline">Privacy Policy</a>
        </p>
      </motion.div>
    </div>
  );
};

export default Auth;
