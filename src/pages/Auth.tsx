import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import PasswordInput from "@/components/PasswordInput";
import { Card, CardContent } from "@/components/ui/card";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useToast } from "@/hooks/use-toast";
import { motion } from "framer-motion";
import { LogIn, UserPlus, CalendarIcon, Phone, ArrowLeft, Mail, Lock, User } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

type AuthView = "login" | "signup" | "forgot";

const Auth = () => {
  const [view, setView] = useState<AuthView>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [dob, setDob] = useState<Date>();
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (view === "login") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        navigate("/dashboard");
      } else if (view === "signup") {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: fullName,
              phone_number: phoneNumber || null,
              date_of_birth: dob ? format(dob, "yyyy-MM-dd") : null,
            },
          },
        });
        if (error) throw error;
        toast({ title: "Account created! 🎉", description: "Welcome to StudyPlanner+! Let's set up your exam." });
        navigate("/setup");
      }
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
            {/* Tab Switcher (only for login/signup) */}
            {view !== "forgot" && (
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
            )}

            {view === "forgot" ? (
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
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3.5">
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
                    <span className="animate-spin">⏳</span>
                  ) : view === "login" ? (
                    <><LogIn className="mr-2 h-4 w-4 stroke-[2.5]" /> Sign In</>
                  ) : (
                    <><UserPlus className="mr-2 h-4 w-4 stroke-[2.5]" /> Create Account</>
                  )}
                </Button>
              </form>
            )}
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
