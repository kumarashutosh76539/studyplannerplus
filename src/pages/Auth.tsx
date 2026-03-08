import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import PasswordInput from "@/components/PasswordInput";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useToast } from "@/hooks/use-toast";
import { motion } from "framer-motion";
import { BookOpen, GraduationCap, Sparkles, CalendarIcon, Phone, ArrowLeft } from "lucide-react";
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
        toast({ title: "Account created! 🎉", description: "Welcome to StudyPilot! Let's set up your exam." });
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
    <div className="min-h-screen gradient-primary flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md"
      >
        <div className="text-center mb-8">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", bounce: 0.5 }}
            className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-white/20 backdrop-blur-sm mb-4"
          >
            <GraduationCap className="w-10 h-10 text-primary-foreground" />
          </motion.div>
          <h1 className="text-4xl font-display font-black text-primary-foreground mb-2">StudyPilot</h1>
          <p className="text-primary-foreground/80 text-lg">Your AI-powered exam prep companion 🚀</p>
        </div>

        <Card className="shadow-2xl border-0 backdrop-blur-sm">
          <CardHeader className="text-center pb-2">
            <CardTitle className="text-2xl font-display">
              {view === "login" ? "Welcome Back! 👋" : view === "signup" ? "Join StudyPilot! 🎉" : "Reset Password 🔐"}
            </CardTitle>
            <CardDescription>
              {view === "login"
                ? "Sign in to continue your study journey"
                : view === "signup"
                ? "Create your account to get started"
                : "We'll send you a link to reset your password"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {view === "forgot" ? (
              <form onSubmit={handleForgotPassword} className="space-y-3">
                <div>
                  <label className="text-xs font-medium mb-1 block text-muted-foreground">Email</label>
                  <Input type="email" placeholder="your@email.com" value={email} onChange={(e) => setEmail(e.target.value)} required className="h-11" />
                </div>
                <Button type="submit" className="w-full h-12 gradient-primary" disabled={loading}>
                  {loading ? "Sending..." : "Send Reset Link"}
                </Button>
                <button type="button" onClick={() => setView("login")} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-primary transition-colors mx-auto">
                  <ArrowLeft className="h-3.5 w-3.5" /> Back to sign in
                </button>
              </form>
            ) : (
              <>
                <form onSubmit={handleSubmit} className="space-y-3">
                  {view === "signup" && (
                    <>
                      <div>
                        <label className="text-xs font-medium mb-1 block text-muted-foreground">Full Name</label>
                        <Input placeholder="Enter your full name" value={fullName} onChange={(e) => setFullName(e.target.value)} required className="h-11" />
                      </div>
                      <div>
                        <label className="text-xs font-medium mb-1 block text-muted-foreground">Date of Birth</label>
                        <Popover>
                          <PopoverTrigger asChild>
                            <Button variant="outline" className={cn("w-full h-11 justify-start text-left text-sm font-normal", !dob && "text-muted-foreground")}>
                              <CalendarIcon className="mr-2 h-4 w-4" />
                              {dob ? format(dob, "PPP") : "Select your date of birth"}
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-auto p-0" align="start">
                            <Calendar mode="single" selected={dob} onSelect={setDob} disabled={(date) => date > new Date() || date < new Date("1950-01-01")} initialFocus className="p-3 pointer-events-auto" captionLayout="dropdown-buttons" fromYear={1950} toYear={new Date().getFullYear()} />
                          </PopoverContent>
                        </Popover>
                      </div>
                      <div>
                        <label className="text-xs font-medium mb-1 block text-muted-foreground">Phone Number (optional)</label>
                        <div className="relative">
                          <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input placeholder="+91 9876543210" value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} className="h-11 pl-10" type="tel" />
                        </div>
                      </div>
                    </>
                  )}
                  <div>
                    <label className="text-xs font-medium mb-1 block text-muted-foreground">Email</label>
                    <Input type="email" placeholder="your@email.com" value={email} onChange={(e) => setEmail(e.target.value)} required className="h-11" />
                  </div>
                  <div>
                    <label className="text-xs font-medium mb-1 block text-muted-foreground">Password</label>
                    <Input type="password" placeholder="Min 6 characters" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} className="h-11" />
                  </div>
                  {view === "login" && (
                    <div className="text-right">
                      <button type="button" onClick={() => setView("forgot")} className="text-xs text-muted-foreground hover:text-primary transition-colors">
                        Forgot password?
                      </button>
                    </div>
                  )}
                  <Button type="submit" className="w-full text-base h-12 gradient-primary mt-1" disabled={loading}>
                    {loading ? <span className="animate-spin">⏳</span> : view === "login" ? <><BookOpen className="mr-2 h-5 w-5" /> Sign In</> : <><Sparkles className="mr-2 h-5 w-5" /> Create Account</>}
                  </Button>
                </form>
                <div className="mt-4 text-center">
                  <button type="button" onClick={() => setView(view === "login" ? "signup" : "login")} className="text-sm text-muted-foreground hover:text-primary transition-colors">
                    {view === "login" ? "Don't have an account? Sign up" : "Already have an account? Sign in"}
                  </button>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
};

export default Auth;
