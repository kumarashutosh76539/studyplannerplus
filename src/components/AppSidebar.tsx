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
  Sun, Moon, Monitor, Gift,
} from "lucide-react";
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarGroupLabel,
  SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarHeader, SidebarFooter,
  useSidebar,
} from "@/components/ui/sidebar";
import { NavLink } from "@/components/NavLink";
import { Separator } from "@/components/ui/separator";
import { useTheme } from "@/components/ThemeProvider";

const mainNav = [
  { title: "Dashboard", url: "/dashboard", icon: Home },
  { title: "My Exams", url: "/my-exams", icon: BookOpen },
  { title: "Today's Progress", url: "/today", icon: CalendarCheck },
  { title: "Stats", url: "/stats", icon: BarChart3 },
  { title: "Bookmarks", url: "/bookmarks", icon: Bookmark },
  { title: "Flashcards", url: "/flashcards", icon: Layers },
  { title: "Doubt Solver", url: "/doubt-solver", icon: MessageCircle },
  { title: "Mock Test", url: "/mock-test", icon: ClipboardList },
  { title: "Premium", url: "/premium", icon: Crown },
  { title: "Profile", url: "/profile", icon: User },
];

const moreNav = [
  { title: "How to Use", url: "/how-to-use", icon: HelpCircle },
  { title: "FAQ", url: "/faq", icon: HelpCircle },
  { title: "Contact Us", url: "/contact", icon: Mail },
  { title: "Privacy Policy", url: "/privacy-policy", icon: Lock },
  { title: "Terms of Service", url: "/terms", icon: FileText },
];

const AppSidebar = () => {
  const { signOut } = useAuth();
  const { isAdmin } = useAdminRole();
  const { avatarUrl, initials } = useAvatar();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { state, toggleSidebar, isMobile } = useSidebar();
  const { theme, setTheme } = useTheme();
  const nextTheme = theme === "light" ? "dark" : theme === "dark" ? "system" : "light";
  const ThemeIcon = theme === "light" ? Sun : theme === "dark" ? Moon : Monitor;
  const themeLabel = theme === "light" ? "Light" : theme === "dark" ? "Dark" : "System";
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
          <img src="/pwa-192x192.png" alt="StudyPlanner+" className="h-9 w-9 rounded-xl flex-shrink-0 shadow-sm" />
          {!collapsed && (
            <span className="text-base font-display font-extrabold gradient-text tracking-tight">StudyPlanner+</span>
          )}
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/70">Menu</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {mainNav.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton isActive={location.pathname === item.url} onClick={() => handleNav(item.url)}>
                    {item.title === "Profile" ? (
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
          <SidebarGroupLabel className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/70">Actions</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton onClick={() => handleNav("/setup")}>
                  <Plus className="h-4 w-4 stroke-[1.8]" />
                  <span className="text-[13px] font-semibold">Add New Exam</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton onClick={() => handleNav("/referrals")}>
                  <Gift className="h-4 w-4 stroke-[1.8] text-primary" />
                  <span className="text-[13px] font-semibold">Refer & Earn</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton onClick={() => {
                  const url = buildReferralUrl(referralCode);
                  const shareData = {
                    title: "StudyPlanner+",
                    text: "I'm using StudyPlanner+ for exam prep — join with my link and help me earn 3 bonus days! 🎁",
                    url,
                  };
                  if (navigator.share) {
                    navigator.share(shareData).catch(() => {});
                  } else {
                    navigator.clipboard.writeText(url);
                    window.alert("Referral link copied to clipboard!");
                  }
                }}>
                  <Share2 className="h-4 w-4 stroke-[1.8]" />
                  <span className="text-[13px] font-semibold">Share App</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton onClick={() => setTheme(nextTheme)}>
                  <ThemeIcon className="h-4 w-4 stroke-[1.8]" />
                  <span className="text-[13px] font-semibold">Theme: {themeLabel}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              {isAdmin && (
                <SidebarMenuItem>
                  <SidebarMenuButton onClick={() => handleNav("/admin")} className="text-primary">
                    <Shield className="h-4 w-4 stroke-[1.8]" />
                    <span className="text-[13px] font-semibold">Admin Panel</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              )}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/70">More</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {moreNav.map((item) => (
                <SidebarMenuItem key={item.title}>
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
              <span className="text-[13px] font-semibold">Sign Out</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
};

export default AppSidebar;