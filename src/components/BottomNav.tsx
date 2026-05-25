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
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-card/98 backdrop-blur-xl border-t border-border/50 md:hidden"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
    >
      <div className="flex items-center justify-around h-[56px] px-1">
        {navItems.map((item: any) => {
          const isActive = location.pathname === item.path || (item.path === "/admin" && location.pathname.startsWith("/admin"));
          return (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              className={cn(
                "flex flex-col items-center justify-center gap-[2px] flex-1 h-full transition-all duration-150 rounded-xl mx-0.5 active:scale-90 active:opacity-70",
                isActive
                  ? "text-primary"
                  : "text-muted-foreground"
              )}
            >
              {item.isProfile ? (
                avatarUrl ? (
                  <img src={avatarUrl} alt="Profile" className={cn("h-6 w-6 rounded-full object-cover", isActive && "ring-2 ring-primary ring-offset-1 ring-offset-card")} />
                ) : (
                  <div className={cn("h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center text-[10px] font-bold text-primary", isActive && "ring-2 ring-primary ring-offset-1 ring-offset-card")}>
                    {initials}
                  </div>
                )
              ) : (
                <item.icon className={cn("h-6 w-6 transition-transform", isActive ? "stroke-[2.75] scale-110" : "stroke-[2.25]")} />
              )}
              <span className={cn("text-[11px] leading-none", isActive ? "font-extrabold" : "font-bold")}>
                {item.label}
              </span>
              {isActive && (
                <div className="absolute bottom-1 w-1 h-1 rounded-full bg-primary" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};

export default BottomNav;
