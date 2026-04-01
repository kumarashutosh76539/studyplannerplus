import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import AppSidebar from "@/components/AppSidebar";
import BottomNav from "@/components/BottomNav";
import NotificationBell from "@/components/NotificationBell";
import { Menu, Crown } from "lucide-react";
import { useSidebar } from "@/components/ui/sidebar";
import { useNotificationChecker } from "@/hooks/useNotifications";
import { useSubscription } from "@/hooks/useSubscription";

const MobileHeader = () => {
  const { toggleSidebar } = useSidebar();
  return (
    <header
      className="sticky top-0 z-40 flex md:hidden h-12 items-center justify-between border-b border-border/50 bg-card/98 backdrop-blur-xl px-4"
      style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}
    >
      <div className="flex items-center gap-2.5">
        <button onClick={toggleSidebar} className="p-1.5 rounded-lg hover:bg-muted active:scale-90 active:opacity-70 transition-all">
          <Menu className="h-5 w-5 text-foreground stroke-[2.5]" />
        </button>
        <img src="/pwa-192x192.png" alt="StudyPlanner+" className="h-7 w-7 rounded-lg" />
        <span className="font-display font-extrabold text-[16px] gradient-text tracking-tight">StudyPlanner+</span>
      </div>
      <NotificationBell />
    </header>
  );
};

const AppLayoutInner = ({ children }: { children: React.ReactNode }) => {
  return (
    <div className="min-h-[100dvh] flex w-full bg-background">
      <AppSidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-40 hidden md:flex h-12 items-center justify-between border-b border-border bg-card/95 backdrop-blur-lg supports-[backdrop-filter]:bg-card/80 px-4">
          <SidebarTrigger />
          <NotificationBell />
        </header>
        <MobileHeader />
        <main className="flex-1 pb-20 md:pb-0">
          {children}
        </main>
      </div>
    </div>
  );
};

const AppLayout = ({ children }: { children: React.ReactNode }) => {
  useNotificationChecker();

  // Request push notification permission on PWA launch
  useEffect(() => {
    const isStandalone = window.matchMedia("(display-mode: standalone)").matches
      || (window.navigator as any).standalone === true;
    if (isStandalone && "Notification" in window && Notification.permission === "default") {
      // Delay slightly so the app loads first
      const timer = setTimeout(() => {
        Notification.requestPermission();
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, []);

  return (
    <SidebarProvider>
      <AppLayoutInner>{children}</AppLayoutInner>
      <BottomNav />
    </SidebarProvider>
  );
};

export default AppLayout;
