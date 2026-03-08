import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import AppSidebar from "@/components/AppSidebar";
import BottomNav from "@/components/BottomNav";
import NotificationBell from "@/components/NotificationBell";
import { Menu } from "lucide-react";
import { useSidebar } from "@/components/ui/sidebar";

const MobileHeader = () => {
  const { toggleSidebar } = useSidebar();
  return (
    <header className="sticky top-0 z-40 flex md:hidden h-12 items-center justify-between border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 px-3">
      <div className="flex items-center gap-2">
        <button onClick={toggleSidebar} className="p-1.5 rounded-md hover:bg-muted transition-colors">
          <Menu className="h-5 w-5 text-foreground" />
        </button>
        <img src="/pwa-192x192.png" alt="StudyPlanner+" className="h-7 w-7 rounded-lg" />
        <span className="font-display font-black text-sm gradient-text">StudyPlanner+</span>
      </div>
      <NotificationBell />
    </header>
  );
};

const AppLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full">
        <AppSidebar />
        <div className="flex-1 flex flex-col min-w-0">
          {/* Desktop/tablet header */}
          <header className="sticky top-0 z-40 hidden md:flex h-12 items-center justify-between border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 px-4">
            <SidebarTrigger />
            <NotificationBell />
          </header>
          {/* Mobile header */}
          <MobileHeader />
          <main className="flex-1 pb-20 md:pb-0">
            {children}
          </main>
        </div>
      </div>
      <BottomNav />
    </SidebarProvider>
  );
};

export default AppLayout;
