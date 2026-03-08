import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import AppSidebar from "@/components/AppSidebar";
import BottomNav from "@/components/BottomNav";
import NotificationBell from "@/components/NotificationBell";

const AppLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full">
        <AppSidebar />
        <div className="flex-1 flex flex-col min-w-0">
          {/* Desktop/tablet header */}
          <header className="hidden md:flex h-12 items-center justify-between border-b border-border px-4">
            <SidebarTrigger />
            <NotificationBell />
          </header>
          {/* Mobile header */}
          <header className="flex md:hidden h-12 items-center justify-between border-b border-border px-3">
            <div className="flex items-center gap-2">
              <img src="/pwa-192x192.png" alt="StudyPlanner+" className="h-7 w-7 rounded-lg" />
              <span className="font-display font-black text-sm gradient-text">StudyPlanner+</span>
            </div>
            <NotificationBell />
          </header>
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
