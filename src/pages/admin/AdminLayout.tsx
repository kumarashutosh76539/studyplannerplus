import { useAdminRole } from "@/hooks/useAdminRole";
import { useAuth } from "@/contexts/AuthContext";
import { Navigate, Link, useLocation } from "react-router-dom";
import { Loader2, LayoutDashboard, Users, BookOpen, BarChart3, ArrowLeft, Shield, Bell, GraduationCap, IndianRupee, Eye, FileSearch, Sparkles, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  { path: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { path: "/admin/growth-metrics", label: "Growth KPI", icon: TrendingUp },
  { path: "/admin/users", label: "Users", icon: Users },
  { path: "/admin/exams", label: "Exams", icon: GraduationCap },
  { path: "/admin/syllabi", label: "Syllabi", icon: BookOpen },
  { path: "/admin/notifications", label: "Notifications", icon: Bell },
  { path: "/admin/analytics", label: "Analytics", icon: BarChart3 },
  { path: "/admin/visitors", label: "Visitors", icon: Eye },
  { path: "/admin/payments", label: "Payments", icon: IndianRupee },
  { path: "/admin/guard-audit", label: "Guard Log", icon: FileSearch },
  { path: "/admin/ai-usage", label: "AI Usage", icon: Sparkles },
];

const AdminLayout = ({ children }: { children: React.ReactNode }) => {
  const { isAdmin, loading } = useAdminRole();
  const { loading: authLoading } = useAuth();
  const location = useLocation();

  if (loading || authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!isAdmin) return <Navigate to="/dashboard" />;

  return (
    <div className="min-h-screen bg-background pb-20 md:pb-0">
      {/* Top Bar */}
      <div className="border-b border-border bg-card sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-3 md:px-4 h-12 md:h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 md:h-5 md:w-5 text-primary" />
            <h1 className="text-sm md:text-lg font-display font-bold">Admin Panel</h1>
          </div>
          <Link to="/dashboard" className="flex items-center gap-1 text-xs md:text-sm text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="h-3.5 w-3.5 md:h-4 md:w-4" /> Back
          </Link>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-3 md:px-4 py-3 md:py-4">
        {/* Nav Tabs - scrollable on mobile */}
        <div className="flex gap-1 mb-4 md:mb-6 bg-muted/50 p-1 rounded-xl overflow-x-auto scrollbar-hide">
          {navItems.map((item) => {
            const active = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={cn(
                  "flex items-center gap-1.5 px-3 md:px-4 py-2 md:py-2.5 rounded-lg text-xs md:text-sm font-medium transition-all whitespace-nowrap flex-shrink-0",
                  active
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <item.icon className="h-3.5 w-3.5 md:h-4 md:w-4" />
                <span className="hidden sm:inline">{item.label}</span>
                <span className="sm:hidden">{item.label.slice(0, 5)}{item.label.length > 5 ? '' : ''}</span>
              </Link>
            );
          })}
        </div>

        {children}
      </div>
    </div>
  );
};

export default AdminLayout;
