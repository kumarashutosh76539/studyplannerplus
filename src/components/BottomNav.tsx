import { useLocation, useNavigate } from "react-router-dom";
import { Home, CalendarCheck, BarChart3, BookOpen, User, Shield } from "lucide-react";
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
    { icon: BookOpen, label: "Exams", path: "/my-exams" },
    { icon: User, label: "Profile", path: "/profile", isProfile: true },
    ...(isAdmin ? [{ icon: Shield, label: "Admin", path: "/admin" }] : []),
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-card border-t border-border shadow-lg md:hidden">
      <div className="flex items-center justify-around h-16 px-2 safe-area-bottom">
        {navItems.map((item: any) => {
          const isActive = location.pathname === item.path || (item.path === "/admin" && location.pathname.startsWith("/admin"));
          return (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              className={cn(
                "flex flex-col items-center justify-center gap-0.5 flex-1 h-full transition-colors rounded-lg mx-0.5",
                isActive
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {item.isProfile ? (
                avatarUrl ? (
                  <img src={avatarUrl} alt="Profile" className={cn("h-6 w-6 rounded-full object-cover", isActive && "ring-2 ring-primary")} />
                ) : (
                  <div className={cn("h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center text-[10px] font-bold text-primary", isActive && "ring-2 ring-primary")}>
                    {initials}
                  </div>
                )
              ) : (
                <item.icon className={cn("h-5 w-5", isActive && "stroke-[2.5]")} />
              )}
              <span className={cn("text-[10px] font-medium", isActive && "font-bold")}>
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
