import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import AppSidebar from "@/components/AppSidebar";
import BottomNav from "@/components/BottomNav";
import NotificationBell from "@/components/NotificationBell";
import { Menu } from "lucide-react";
import { useSidebar } from "@/components/ui/sidebar";
import { useNotificationChecker } from "@/hooks/useNotifications";

const AppLayout = ({ children }: { children: React.ReactNode }) => {
  useNotificationChecker();
  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-background">
        <AppSidebar />
        <div className="flex-1 flex flex-col min-w-0">
          {/* Desktop/tablet header */}
          <header className="sticky top-0 z-40 hidden md:flex h-12 items-center justify-between border-b border-border bg-card/95 backdrop-blur-lg supports-[backdrop-filter]:bg-card/80 px-4">
            <SidebarTrigger />
            <NotificationBell />
          </header>
          {/* Mobile header */}
          <MobileHeader />
          <main className="flex-1 pb-16 md:pb-0">
            {children}
          </main>
        </div>
      </div>
      <BottomNav />
    </SidebarProvider>
  );
};

export default AppLayout;