import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import AppSidebar from "@/components/AppSidebar";
import BottomNav from "@/components/BottomNav";
import NotificationBell from "@/components/NotificationBell";
import ErrorBoundary from "@/components/ErrorBoundary";
import { Menu, Crown, AlertTriangle, Clock } from "lucide-react";
import { useSidebar } from "@/components/ui/sidebar";
import { useNotificationChecker } from "@/hooks/useNotifications";
import { useSubscription } from "@/hooks/useSubscription";

const MobileHeader = () => {
  const { toggleSidebar } = useSidebar();
  return (
    <header
      className="sticky top-0 z-40 flex lg:hidden h-14 items-center justify-between border-b border-border/50 bg-card/85 backdrop-blur-2xl px-3"
      style={{ paddingTop: "env(safe-area-inset-top, 0px)" }}
    >
      <div className="flex items-center gap-2">
        <button
          onClick={toggleSidebar}
          className="h-10 w-10 inline-flex items-center justify-center rounded-xl hover:bg-muted active:scale-90 active:bg-muted/80 transition-all"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5 text-foreground stroke-[2.5]" />
        </button>
        <div className="flex items-center gap-2">
          <img src="/pwa-192x192.png" alt="StudyPlanner+" className="h-7 w-7 rounded-lg shadow-sm" />
          <span className="font-display font-extrabold text-[15px] gradient-text tracking-tight">
            StudyPlanner+
          </span>
        </div>
      </div>
      <ErrorBoundary fallback={null}>
        <NotificationBell />
      </ErrorBoundary>
    </header>
  );
};

const PremiumBanner = () => {
  const { isExpired, isTrialActive, trialDaysLeft, hasPendingPayment } = useSubscription();
  const navigate = useNavigate();
  const location = useLocation();

  if (location.pathname === "/premium" || location.pathname === "/profile") return null;

  const baseRow =
    "px-4 py-2.5 flex items-center justify-between gap-2 cursor-pointer active:opacity-80 transition-all";

  if (hasPendingPayment && isExpired) {
    return (
      <div
        className={`${baseRow} bg-gradient-to-r from-yellow-500/15 via-yellow-500/10 to-yellow-500/5 border-b border-yellow-500/25`}
        onClick={() => navigate("/premium")}
        role="button"
      >
        <span className="text-[12px] font-bold text-yellow-600 dark:text-yellow-400 flex items-center gap-2 min-w-0">
          <span className="h-6 w-6 rounded-lg bg-yellow-500/20 flex items-center justify-center flex-shrink-0">
            <Clock className="h-3.5 w-3.5" />
          </span>
          <span className="truncate">Payment under review — Premium activates soon</span>
        </span>
        <span className="text-[11px] font-extrabold text-yellow-600 dark:text-yellow-400 underline decoration-2 underline-offset-2 flex-shrink-0">
          View
        </span>
      </div>
    );
  }

  if (isExpired) {
    return (
      <div
        className={`${baseRow} bg-gradient-to-r from-destructive/15 via-destructive/10 to-destructive/5 border-b border-destructive/25`}
        onClick={() => navigate("/premium")}
        role="button"
      >
        <span className="text-[12px] font-bold text-destructive flex items-center gap-2 min-w-0">
          <span className="h-6 w-6 rounded-lg bg-destructive/20 flex items-center justify-center flex-shrink-0">
            <AlertTriangle className="h-3.5 w-3.5" />
          </span>
          <span className="truncate">Trial expired — Upgrade to continue</span>
        </span>
        <span className="text-[11px] font-extrabold text-destructive underline decoration-2 underline-offset-2 flex-shrink-0">
          Upgrade
        </span>
      </div>
    );
  }

  if (isTrialActive && trialDaysLeft <= 1) {
    return (
      <div
        className={`${baseRow} bg-gradient-to-r from-primary/15 via-primary/10 to-secondary/5 border-b border-primary/20`}
        onClick={() => navigate("/premium")}
        role="button"
      >
        <span className="text-[12px] font-bold text-primary flex items-center gap-2 min-w-0">
          <span className="h-6 w-6 rounded-lg bg-primary/20 flex items-center justify-center flex-shrink-0">
            <Crown className="h-3.5 w-3.5" />
          </span>
          <span className="truncate">Trial ends today — Upgrade now</span>
        </span>
        <span className="text-[11px] font-extrabold text-primary underline decoration-2 underline-offset-2 flex-shrink-0">
          View Plans
        </span>
      </div>
    );
  }

  return null;
};

const PageTransition = ({ children }: { children: React.ReactNode }) => {
  const location = useLocation();
  return (
    <div key={location.pathname} className="animate-fade-in">
      {children}
    </div>
  );
};

const AppLayoutInner = ({ children }: { children: React.ReactNode }) => {
  return (
    <div className="min-h-[100dvh] flex w-full bg-background">
      <AppSidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-40 hidden lg:flex h-14 items-center justify-between border-b border-border/60 bg-card/80 backdrop-blur-2xl px-5">
          <div className="flex items-center gap-3">
            <SidebarTrigger />
            <div className="flex items-center gap-2">
              <img src="/pwa-192x192.png" alt="StudyPlanner+" className="h-7 w-7 rounded-lg" />
              <span className="font-display font-extrabold text-[15px] gradient-text tracking-tight">
                StudyPlanner+
              </span>
            </div>
          </div>
          <ErrorBoundary fallback={null}>
            <NotificationBell />
          </ErrorBoundary>
        </header>
        <MobileHeader />
        <PremiumBanner />
        <main className="flex-1 pb-24 lg:pb-6">
          <PageTransition>{children}</PageTransition>
        </main>
      </div>
    </div>
  );
};

const AppLayout = ({ children }: { children: React.ReactNode }) => {
  useNotificationChecker();

  // Request push notification permission on PWA launch
  useEffect(() => {
    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as any).standalone === true;
    if (isStandalone && "Notification" in window && Notification.permission === "default") {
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
