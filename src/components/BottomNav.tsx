import { useLocation, useNavigate } from "react-router-dom";
import { Home, CalendarCheck, BarChart3, FileText, User, Shield } from "lucide-react";
import { useAdminRole } from "@/hooks/useAdminRole";
import { useAvatar } from "@/hooks/useAvatar";
import { useLanguage } from "@/contexts/LanguageContext";
import { cn } from "@/lib/utils";

const BottomNav = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { isAdmin } = useAdminRole();
  const { avatarUrl, initials } = useAvatar();
  const { t } = useLanguage();

  const navItems = [
    { icon: Home, label: t("Home", "होम"), path: "/dashboard" },
    { icon: CalendarCheck, label: t("Today", "आज"), path: "/today" },
    { icon: BarChart3, label: t("Stats", "आंकड़े"), path: "/stats" },
    { icon: FileText, label: t("Mock", "मॉक"), path: "/mock-test" },
    { icon: User, label: t("Profile", "प्रोफ़ाइल"), path: "/profile", isProfile: true },
    ...(isAdmin ? [{ icon: Shield, label: t("Admin", "एडमिन"), path: "/admin" }] : []),
  ];

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-50 lg:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
    >
      {/* Subtle gradient fade above the nav */}
      <div aria-hidden className="absolute -top-6 left-0 right-0 h-6 bg-gradient-to-t from-background/95 to-transparent pointer-events-none" />

      <div className="relative bg-card/95 backdrop-blur-2xl border-t border-border/60 shadow-[0_-4px_24px_-12px_rgba(0,0,0,0.15)]">
        <div className="flex items-stretch justify-around h-[62px] px-1">
          {navItems.map((item: any) => {
            const isActive =
              location.pathname === item.path ||
              (item.path === "/admin" && location.pathname.startsWith("/admin"));
            return (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                className={cn(
                  "relative flex flex-col items-center justify-center gap-[3px] flex-1 transition-all duration-200 rounded-2xl mx-0.5 active:scale-90",
                  isActive ? "text-primary" : "text-muted-foreground hover:text-foreground/80",
                )}
                aria-label={item.label}
                aria-current={isActive ? "page" : undefined}
              >
                {/* Active pill background */}
                {isActive && (
                  <span
                    aria-hidden
                    className="absolute inset-x-2 top-1.5 bottom-1.5 rounded-2xl bg-primary/10 animate-scale-in"
                  />
                )}
                {/* Top accent bar */}
                {isActive && (
                  <span
                    aria-hidden
                    className="absolute top-0 left-1/2 -translate-x-1/2 h-[3px] w-8 rounded-b-full bg-gradient-to-r from-primary to-secondary"
                  />
                )}

                <div className="relative">
                  {item.isProfile ? (
                    avatarUrl ? (
                      <img
                        src={avatarUrl}
                        alt="Profile"
                        className={cn(
                          "h-6 w-6 rounded-full object-cover transition-all",
                          isActive && "ring-2 ring-primary ring-offset-2 ring-offset-card scale-110",
                        )}
                      />
                    ) : (
                      <div
                        className={cn(
                          "h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center text-[10px] font-bold text-primary transition-all",
                          isActive && "ring-2 ring-primary ring-offset-2 ring-offset-card scale-110",
                        )}
                      >
                        {initials}
                      </div>
                    )
                  ) : (
                    <item.icon
                      className={cn(
                        "h-[22px] w-[22px] transition-all duration-200",
                        isActive ? "stroke-[2.5] scale-110" : "stroke-[2]",
                      )}
                    />
                  )}
                </div>

                <span
                  className={cn(
                    "relative text-[10.5px] leading-none transition-all",
                    isActive ? "font-extrabold" : "font-semibold",
                  )}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
};

export default BottomNav;
