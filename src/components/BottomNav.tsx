import { useLocation, useNavigate } from "react-router-dom";
import { Home, CalendarCheck, BarChart3, FileText, User, Shield } from "lucide-react";
import { useAdminRole } from "@/hooks/useAdminRole";
import { useAvatar } from "@/hooks/useAvatar";
import { cn } from "@/lib/utils";

const BottomNav = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { isAdmin } = useAdminRole();
  const { avatarUrl, initials } = useAvatar();

  const navItems = [
    { icon: Home, label: "Home", path: "/dashboard" },
    { icon: CalendarCheck, label: "Today", path: "/today" },
    { icon: BarChart3, label: "Stats", path: "/stats" },
    { icon: FileText, label: "Mock Test", path: "/mock-test" },
    { icon: User, label: "Profile", path: "/profile", isProfile: true },
    ...(isAdmin ? [{ icon: Shield, label: "Admin", path: "/admin" }] : []),
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-card/95 backdrop-blur-lg border-t border-border shadow-[0_-2px_10px_rgba(0,0,0,0.05)] dark:shadow-[0_-2px_10px_rgba(0,0,0,0.3)] md:hidden">
      <div className="flex items-center justify-around h-[56px] px-1 safe-area-bottom">
        {navItems.map((item: any) => {
          const isActive = location.pathname === item.path || (item.path === "/admin" && location.pathname.startsWith("/admin"));
          return (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              className={cn(
                "flex flex-col items-center justify-center gap-[2px] flex-1 h-full transition-all duration-200 rounded-lg mx-0.5 active:scale-95",
                isActive
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {item.isProfile ? (
                avatarUrl ? (
                  <img src={avatarUrl} alt="Profile" className={cn("h-5 w-5 rounded-full object-cover", isActive && "ring-2 ring-primary ring-offset-1 ring-offset-card")} />
                ) : (
                  <div className={cn("h-5 w-5 rounded-full bg-primary/10 flex items-center justify-center text-[9px] font-semibold text-primary", isActive && "ring-2 ring-primary ring-offset-1 ring-offset-card")}>
                    {initials}
                  </div>
                )
              ) : (
                <item.icon className={cn("h-[20px] w-[20px]", isActive ? "stroke-[2.5]" : "stroke-[1.8]")} />
              )}
              <span className={cn("text-[10px] leading-tight", isActive ? "font-semibold" : "font-medium")}>
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};

export default BottomNav;