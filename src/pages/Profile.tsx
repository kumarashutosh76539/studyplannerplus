import { useEffect, useState, useRef } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import PasswordInput from "@/components/PasswordInput";
import { useToast } from "@/hooks/use-toast";
import { useTheme } from "@/components/ThemeProvider";
import { useLanguage } from "@/contexts/LanguageContext";
import { useAvatar } from "@/hooks/useAvatar";
import { User, Mail, Save, LogOut, Phone, KeyRound, Shield, FileText, Sun, Moon, Monitor, Calendar, Camera, Loader2, Globe } from "lucide-react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { format } from "date-fns";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import NotificationSettings from "@/components/NotificationSettings";

const Profile = () => {
  const { user, signOut } = useAuth();
  const { toast } = useToast();
  const { theme, setTheme } = useTheme();
  const { language, setLanguage, t } = useLanguage();
  const { avatarUrl, initials, uploadAvatar } = useAvatar();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [avatarLoading, setAvatarLoading] = useState(false);
  const [fullName, setFullName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [loading, setLoading] = useState(false);

  const [passwordDialogOpen, setPasswordDialogOpen] = useState(false);
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordLoading, setPasswordLoading] = useState(false);

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 30 * 1024) {
      toast({ title: "File too large", description: `Max 30KB allowed. Your file is ${(file.size / 1024).toFixed(1)}KB.`, variant: "destructive" });
      return;
    }
    if (!file.type.startsWith("image/")) {
      toast({ title: "Invalid file", description: "Please upload an image.", variant: "destructive" });
      return;
    }
    setAvatarLoading(true);
    try {
      await uploadAvatar(file);
      toast({ title: "Profile picture updated! 📸" });
    } catch (err: any) {
      toast({ title: "Upload failed", description: err.message, variant: "destructive" });
    }
    setAvatarLoading(false);
  };

  useEffect(() => {
    if (user) fetchProfile();
  }, [user]);

  const fetchProfile = async () => {
    const { data } = await supabase
      .from("profiles")
      .select("full_name, phone_number, date_of_birth")
      .eq("user_id", user!.id)
      .single();
    setFullName(data?.full_name || "");
    setPhoneNumber(String((data as any)?.phone_number || "").replace(/\D/g, "").slice(-10));
    setDateOfBirth((data as any)?.date_of_birth || "");
  };

  const handleSave = async () => {
    if (!user) return;
    if (phoneNumber && !/^[6-9]\d{9}$/.test(phoneNumber)) {
      toast({ title: t("Invalid phone number", "अमान्य फ़ोन नंबर"), description: t("Enter a valid 10-digit Indian mobile number starting with 6-9.", "6-9 से शुरू होने वाला 10 अंकों का वैध मोबाइल नंबर डालें।"), variant: "destructive" });
      return;
    }
    setLoading(true);
    // Enforce phone uniqueness — block if number is linked to another account
    if (phoneNumber) {
      const { data: phoneOwner } = await supabase
        .from("profiles")
        .select("user_id")
        .eq("phone_number", phoneNumber)
        .neq("user_id", user.id)
        .maybeSingle();
      if (phoneOwner) {
        toast({ title: "Phone already in use", description: "This phone number is already linked to another account.", variant: "destructive" });
        setLoading(false);
        return;
      }
    }
    const { data, error } = await supabase
      .from("profiles")
      .update({ full_name: fullName, phone_number: phoneNumber, date_of_birth: dateOfBirth || null } as any)
      .eq("user_id", user.id)
      .select();
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else if (!data || data.length === 0) {
      toast({ title: "Could not save", description: "Your changes were not saved. Please sign in again and retry.", variant: "destructive" });
    } else {
      await fetchProfile();
      toast({ title: "Profile updated! ✅" });
    }
    setLoading(false);
  };


  const handleChangePassword = async () => {
    if (!oldPassword) {
      toast({ title: "Enter current password", variant: "destructive" });
      return;
    }
    if (newPassword.length < 6) {
      toast({ title: "Password too short", description: "Minimum 6 characters required.", variant: "destructive" });
      return;
    }
    if (newPassword !== confirmPassword) {
      toast({ title: "Passwords don't match", description: "Please re-enter.", variant: "destructive" });
      return;
    }
    setPasswordLoading(true);

    // Verify old password by re-signing in
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: user?.email || "",
      password: oldPassword,
    });
    if (signInError) {
      toast({ title: "Current password is incorrect", variant: "destructive" });
      setPasswordLoading(false);
      return;
    }

    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Password changed! 🔒" });
      setOldPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordDialogOpen(false);
    }
    setPasswordLoading(false);
  };

  const themeOptions = [
    { value: "light" as const, label: t("Light", "लाइट"), icon: Sun },
    { value: "dark" as const, label: t("Dark", "डार्क"), icon: Moon },
    { value: "system" as const, label: t("System", "सिस्टम"), icon: Monitor },
  ];

  return (
    <div className="p-4 md:p-6 max-w-lg mx-auto space-y-4 pb-24">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
        <h1 className="text-2xl font-display font-black gradient-text">{t("My Profile", "मेरी प्रोफ़ाइल")}</h1>

        {/* Avatar */}
        <div className="flex flex-col items-center gap-2">
          <div className="relative group">
            <div className="h-24 w-24 rounded-full overflow-hidden bg-muted border-4 border-primary/20 shadow-lg">
              {avatarUrl ? (
                <img src={avatarUrl} alt="Profile" className="h-full w-full object-cover" />
              ) : (
                <div className="h-full w-full flex items-center justify-center bg-primary/10">
                  <span className="text-2xl font-display font-bold text-primary">{initials}</span>
                </div>
              )}
            </div>
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={avatarLoading}
              className="absolute bottom-0 right-0 h-8 w-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-md hover:bg-primary/90 transition-colors"
            >
              {avatarLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
            </button>
            <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />
          </div>
          <p className="text-xs text-muted-foreground">{t("Tap camera to change photo", "फ़ोटो बदलने के लिए कैमरा दबाएँ")}</p>
        </div>

        {/* Personal Info */}
        <Card className="border-0 shadow-lg">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <User className="h-5 w-5 text-primary" /> {t("Personal Info", "व्यक्तिगत जानकारी")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <label className="text-xs font-semibold mb-1 block text-muted-foreground">{t("Full Name", "पूरा नाम")}</label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground z-10 pointer-events-none" />
                <Input value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder={t("Enter your name", "अपना नाम लिखें")} className="h-11 pl-10 bg-transparent" />
              </div>
            </div>
            <div>
              <label className="text-xs font-semibold mb-1 block text-muted-foreground">{t("Email", "ईमेल")}</label>
              <div className="flex items-center gap-2 h-11 px-3 rounded-lg bg-muted text-muted-foreground text-sm">
                <Mail className="h-4 w-4 flex-shrink-0" />
                <span className="truncate">{user?.email}</span>
              </div>
            </div>
            <div>
              <label className="text-xs font-semibold mb-1 block text-muted-foreground">{t("Date of Birth", "जन्म तिथि")}</label>
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground z-10 pointer-events-none" />
                <Input
                  type="date"
                  value={dateOfBirth}
                  onChange={(e) => setDateOfBirth(e.target.value)}
                  className="h-11 pl-10 bg-transparent"
                />
              </div>
            </div>
            <div>
              <label className="text-xs font-semibold mb-1 block text-muted-foreground">{t("Phone Number", "फ़ोन नंबर")}</label>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground z-10 pointer-events-none" />
                <span className="absolute left-9 top-1/2 -translate-y-1/2 text-sm text-muted-foreground z-10 pointer-events-none">+91</span>
                <Input
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, "").slice(0, 10))}
                  placeholder="9876543210"
                  className="h-11 pl-[4.5rem] bg-transparent"
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                />
              </div>
              {phoneNumber && !/^[6-9]\d{9}$/.test(phoneNumber) && (
                <p className="text-[11px] text-destructive mt-1">
                  {t("Enter a valid 10-digit Indian mobile number starting with 6-9.", "6-9 से शुरू होने वाला वैध 10 अंकों का मोबाइल नंबर डालें।")}
                </p>
              )}
            </div>

            <Button onClick={handleSave} disabled={loading} className="w-full h-11 gradient-primary font-bold">
              <Save className="h-4 w-4 mr-2" />
              {loading ? t("Saving...", "सहेज रहे हैं...") : t("Save Changes", "बदलाव सहेजें")}
            </Button>
          </CardContent>
        </Card>

        {/* Appearance */}
        <Card className="border-0 shadow-lg">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <Sun className="h-5 w-5 text-primary" /> {t("Appearance", "दिखावट")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-2">
              {themeOptions.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => setTheme(opt.value)}
                  className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border-2 transition-all ${
                    theme === opt.value
                      ? "border-primary bg-primary/10"
                      : "border-border hover:border-primary/40"
                  }`}
                >
                  <opt.icon className={`h-5 w-5 ${theme === opt.value ? "text-primary" : "text-muted-foreground"}`} />
                  <span className={`text-xs font-medium ${theme === opt.value ? "text-primary" : "text-muted-foreground"}`}>{opt.label}</span>
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Language */}
        <Card className="border-0 shadow-lg">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <Globe className="h-5 w-5 text-primary" /> {t("App Language", "ऐप की भाषा")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-2">
              {([
                { value: "english" as const, label: "English", flag: "🇬🇧" },
                { value: "hindi" as const, label: "हिन्दी", flag: "🇮🇳" },
              ]).map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => setLanguage(opt.value)}
                  className={`flex items-center gap-2 p-3 rounded-xl border-2 transition-all ${
                    language === opt.value
                      ? "border-primary bg-primary/10"
                      : "border-border hover:border-primary/40"
                  }`}
                >
                  <span className="text-lg">{opt.flag}</span>
                  <span className={`text-sm font-semibold ${language === opt.value ? "text-primary" : "text-muted-foreground"}`}>{opt.label}</span>
                </button>
              ))}
            </div>
            <p className="text-[10px] text-muted-foreground mt-2">
              {t(
                "Switches the entire app interface and AI-generated content (quizzes, flashcards, study plans) to the selected language.",
                "पूरे ऐप का इंटरफ़ेस और AI-जनित सामग्री (क्विज़, फ्लैशकार्ड, अध्ययन योजनाएँ) चुनी गई भाषा में बदल देता है।",
              )}
            </p>
          </CardContent>
        </Card>

        {/* Notifications & Reminders */}
        <NotificationSettings />

        {/* Security */}
        <Card className="border-0 shadow-lg">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <Shield className="h-5 w-5 text-primary" /> {t("Security", "सुरक्षा")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Dialog open={passwordDialogOpen} onOpenChange={setPasswordDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" className="w-full h-11 justify-start gap-2">
                  <KeyRound className="h-4 w-4" /> {t("Change Password", "पासवर्ड बदलें")}
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-sm">
                <DialogHeader>
                  <DialogTitle>{t("Change Password", "पासवर्ड बदलें")}</DialogTitle>
                </DialogHeader>
                <div className="space-y-3 pt-2">
                  <div>
                    <label className="text-xs font-semibold mb-1 block">{t("Current Password", "मौजूदा पासवर्ड")}</label>
                    <PasswordInput value={oldPassword} onChange={(e) => setOldPassword(e.target.value)} placeholder={t("Enter current password", "मौजूदा पासवर्ड डालें")} className="h-11" />
                  </div>
                  <div>
                    <label className="text-xs font-semibold mb-1 block">{t("New Password", "नया पासवर्ड")}</label>
                    <PasswordInput value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder={t("Min 6 characters", "कम से कम 6 अक्षर")} className="h-11" />
                  </div>
                  <div>
                    <label className="text-xs font-semibold mb-1 block">{t("Confirm Password", "पासवर्ड पुष्टि करें")}</label>
                    <PasswordInput value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder={t("Re-enter password", "पासवर्ड दोबारा डालें")} className="h-11" />
                  </div>
                  <Button onClick={handleChangePassword} disabled={passwordLoading} className="w-full h-11 gradient-primary font-bold">
                    {passwordLoading ? t("Updating...", "अपडेट हो रहा है...") : t("Update Password", "पासवर्ड अपडेट करें")}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </CardContent>
        </Card>

        {/* Legal */}
        <Card className="border-0 shadow-lg">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <FileText className="h-5 w-5 text-primary" /> {t("Legal", "कानूनी")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1">
            <Link to="/privacy-policy">
              <Button variant="ghost" className="w-full h-10 justify-start text-sm">📄 {t("Privacy Policy", "गोपनीयता नीति")}</Button>
            </Link>
            <Link to="/terms">
              <Button variant="ghost" className="w-full h-10 justify-start text-sm">📋 {t("Terms & Conditions", "नियम और शर्तें")}</Button>
            </Link>
          </CardContent>
        </Card>

        {/* Sign Out */}
        <Card className="border-0 shadow-lg">
          <CardContent className="p-4">
            <Button
              variant="outline"
              onClick={signOut}
              className="w-full h-11 text-destructive border-destructive/30 hover:bg-destructive/10"
            >
              <LogOut className="h-4 w-4 mr-2" /> {t("Sign Out", "साइन आउट")}
            </Button>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
};

export default Profile;
