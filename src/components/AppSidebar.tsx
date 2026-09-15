import { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useAdminRole } from "@/hooks/useAdminRole";
import { useAvatar } from "@/hooks/useAvatar";
import { supabase } from "@/integrations/supabase/client";
import { buildReferralUrl } from "@/lib/referral";
import {
  Home, BookOpen, CalendarCheck, User, Plus, LogOut, BarChart3, GraduationCap, Shield,
  Bookmark, FileText, Lock, HelpCircle, Mail, Layers, MessageCircle, Share2, ClipboardList, Crown,
  Sun, Moon, Monitor, Gift, History,
} from "lucide-react";
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarGroupLabel,
  SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarHeader, SidebarFooter,
  useSidebar,
} from "@/components/ui/sidebar";
import { NavLink } from "@/components/NavLink";
import { Separator } from "@/components/ui/separator";
import { useTheme } from "@/components/ThemeProvider";
import { useLanguage } from "@/contexts/LanguageContext";
import { LogoMark } from "@/components/BrandLogo";
import { Button } from "@/components/ui/button";


const AppSidebar = () => {
  const { signOut } = useAuth();
  const { isAdmin } = useAdminRole();
  const { avatarUrl, initials } = useAvatar();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { state, toggleSidebar, isMobile } = useSidebar();
  const { theme, setTheme } = useTheme();
  const { t, language, setLanguage } = useLanguage();
  const nextTheme = theme === "light" ? "dark" : theme === "dark" ? "system" : "light";
  const ThemeIcon = theme === "light" ? Sun : theme === "dark" ? Moon : Monitor;
  const themeLabel = theme === "light" ? t("Light", "लाइट") : theme === "dark" ? t("Dark", "डार्क") : t("System", "सिस्टम");

  const mainNav = [
    { title: t("Dashboard", "डैशबोर्ड"), url: "/dashboard", icon: Home },
    { title: t("My Exams", "मेरी परीक्षाएँ"), url: "/my-exams", icon: BookOpen },
    { title: t("Today's Progress", "आज की प्रगति"), url: "/today", icon: CalendarCheck },
    { title: t("Stats", "आंकड़े"), url: "/stats", icon: BarChart3 },
    { title: t("Study History", "अध्ययन इतिहास"), url: "/history", icon: History },
    { title: t("Bookmarks", "बुकमार्क"), url: "/bookmarks", icon: Bookmark },
    { title: t("Flashcards", "फ्लैशकार्ड"), url: "/flashcards", icon: Layers },
    { title: t("Doubt Solver", "डाउट सॉल्वर"), url: "/doubt-solver", icon: MessageCircle },
    { title: t("Mock Test", "मॉक टेस्ट"), url: "/mock-test", icon: ClipboardList },
    { title: t("Premium", "प्रीमियम"), url: "/premium", icon: Crown },
    { title: t("Profile", "प्रोफ़ाइल"), url: "/profile", icon: User },
  ];
  const moreNav = [
    { title: t("How to Use", "कैसे उपयोग करें"), url: "/how-to-use", icon: HelpCircle },
    { title: t("FAQ", "सामान्य प्रश्न"), url: "/faq", icon: HelpCircle },
    { title: t("Contact Us", "संपर्क करें"), url: "/contact", icon: Mail },
    { title: t("Privacy Policy", "गोपनीयता नीति"), url: "/privacy-policy", icon: Lock },
    { title: t("Terms of Service", "सेवा की शर्तें"), url: "/terms", icon: FileText },
  ];
  const collapsed = state === "collapsed";
  const location = useLocation();
  const [referralCode, setReferralCode] = useState<string | null>(null);

  useEffect(() => {
    if (!user?.id) return;
    supabase.from("profiles").select("referral_code").eq("user_id", user.id).maybeSingle()
      .then(({ data }) => setReferralCode((data as any)?.referral_code ?? null));
  }, [user?.id]);

  const handleNav = (url: string) => {
    navigate(url);
    if (isMobile) toggleSidebar();
  };


  return (
    <Sidebar collapsible="offcanvas">
      <SidebarHeader className="p-4">
        <div className="flex items-center gap-2.5">
          <LogoMark size={36} className="flex-shrink-0" />
          {!collapsed && (
            <span className="text-base font-display font-extrabold gradient-text tracking-tight">StudyPlanner+</span>
          )}
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/70">{t("Menu", "मेन्यू")}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {mainNav.map((item) => (
                <SidebarMenuItem key={item.url}>
                  <SidebarMenuButton isActive={location.pathname === item.url} onClick={() => handleNav(item.url)}>
                    {item.url === "/profile" ? (
                      avatarUrl ? (
                        <img src={avatarUrl} alt="Profile" className="h-4 w-4 rounded-full object-cover" />
                      ) : (
                        <div className="h-4 w-4 rounded-full bg-primary/10 flex items-center justify-center text-[8px] font-semibold text-primary">{initials}</div>
                      )
                    ) : (
                      <item.icon className="h-4 w-4 stroke-[1.8]" />
                    )}
                    <span className="text-[13px] font-semibold">{item.title}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/70">{t("Actions", "क्रियाएँ")}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton onClick={() => handleNav("/setup")}>
                  <Plus className="h-4 w-4 stroke-[1.8]" />
                  <span className="text-[13px] font-semibold">{t("Add New Exam", "नई परीक्षा जोड़ें")}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton onClick={() => handleNav("/referrals")}>
                  <Gift className="h-4 w-4 stroke-[1.8] text-primary" />
                  <span className="text-[13px] font-semibold">{t("Refer & Earn", "रेफर करें और कमाएँ")}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton onClick={() => {
                  const url = buildReferralUrl(referralCode);
                  const shareData = {
                    title: "StudyPlanner+",
                    text: t(
                      "I'm using StudyPlanner+ for exam prep — join with my link and help me earn 3 bonus days! 🎁",
                      "मैं StudyPlanner+ से परीक्षा की तैयारी कर रहा हूँ — मेरी लिंक से जुड़ें और मुझे 3 बोनस दिन दिलाएँ! 🎁",
                    ),
                    url,
                  };
                  if (navigator.share) {
                    navigator.share(shareData).catch(() => {});
                  } else {
                    navigator.clipboard.writeText(url);
                    window.alert(t("Referral link copied to clipboard!", "रेफरल लिंक कॉपी हो गई!"));
                  }
                }}>
                  <Share2 className="h-4 w-4 stroke-[1.8]" />
                  <span className="text-[13px] font-semibold">{t("Share App", "ऐप शेयर करें")}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton onClick={() => setTheme(nextTheme)}>
                  <ThemeIcon className="h-4 w-4 stroke-[1.8]" />
                  <span className="text-[13px] font-semibold">{t("Theme", "थीम")}: {themeLabel}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton onClick={() => setLanguage(language === "english" ? "hindi" : "english")}>
                  <span className="h-4 w-4 inline-flex items-center justify-center text-[12px]">🌐</span>
                  <span className="text-[13px] font-semibold">{t("Language", "भाषा")}: {language === "english" ? "English" : "हिन्दी"}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              {isAdmin && (
                <SidebarMenuItem>
                  <SidebarMenuButton onClick={() => handleNav("/admin")} className="text-primary">
                    <Shield className="h-4 w-4 stroke-[1.8]" />
                    <span className="text-[13px] font-semibold">{t("Admin Panel", "एडमिन पैनल")}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              )}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/70">{t("More", "और")}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {moreNav.map((item) => (
                <SidebarMenuItem key={item.url}>
                  <SidebarMenuButton isActive={location.pathname === item.url} onClick={() => handleNav(item.url)}>
                    <item.icon className="h-4 w-4 stroke-[1.8]" />
                    <span className="text-[13px] font-semibold">{item.title}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="p-3">
        <Separator className="mb-2" />
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton onClick={signOut} className="text-destructive hover:text-destructive">
              <LogOut className="h-4 w-4 stroke-[1.8]" />
              <span className="text-[13px] font-semibold">{t("Sign Out", "साइन आउट")}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
        {!collapsed && (
          <Button
            type="button"
            variant="ghost"
            onClick={() => handleNav("/copyright")}
            className="mt-2 h-7 w-full text-center text-[10px] font-medium text-muted-foreground hover:text-primary"
          >
            © {new Date().getFullYear()} StudyPlanner+
          </Button>
        )}
      </SidebarFooter>
    </Sidebar>
  );
};

export default AppSidebar;