import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { ThemeProvider } from "@/components/ThemeProvider";
import InstallPWA from "@/components/InstallPWA";
import PWAUpdatePrompt from "@/components/PWAUpdatePrompt";
import InstallRequiredModal from "@/components/InstallRequiredModal";
import PageViewTracker from "@/components/PageViewTracker";
import ScrollToTop from "@/components/ScrollToTop";
import MobileBackHandler from "@/components/MobileBackHandler";
import AppLayout from "@/components/AppLayout";
import SubscriptionGuard from "@/components/SubscriptionGuard";
import ErrorBoundary from "@/components/ErrorBoundary";
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import ExamSetup from "./pages/ExamSetup";
import Dashboard from "./pages/Dashboard";
import MyExams from "./pages/MyExams";
import TodayProgress from "./pages/TodayProgress";
import Profile from "./pages/Profile";
import Bookmarks from "./pages/Bookmarks";
import StudyHistory from "./pages/StudyHistory";
import Referrals from "./pages/Referrals";
import Stats from "./pages/Stats";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import Terms from "./pages/Terms";
import RefundPolicy from "./pages/RefundPolicy";
import CopyrightPage from "./pages/Copyright";
import FAQ from "./pages/FAQ";
import ContactUs from "./pages/ContactUs";
import ResetPassword from "./pages/ResetPassword";
import MockTestPage from "./pages/MockTestPage";
import Flashcards from "./pages/Flashcards";
import DoubtSolver from "./pages/DoubtSolver";
import NotFound from "./pages/NotFound";
import PressKit from "./pages/PressKit";
import HowToUse from "./pages/HowToUse";
import Premium from "./pages/Premium";
import PremiumHistory from "./pages/PremiumHistory";
import AdminLayout from "./pages/admin/AdminLayout";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminUsers from "./pages/admin/AdminUsers";
import AdminSyllabi from "./pages/admin/AdminSyllabi";
import AdminExams from "./pages/admin/AdminExams";
import AdminAnalytics from "./pages/admin/AdminAnalytics";
import AdminNotifications from "./pages/admin/AdminNotifications";
import AdminPayments from "./pages/admin/AdminPayments";
import AdminVisitors from "./pages/admin/AdminVisitors";
import AdminGuardAudit from "./pages/admin/AdminGuardAudit";
import AdminAIUsage from "./pages/admin/AdminAIUsage";
import GrowthMetrics from "./pages/admin/GrowthMetrics";

const queryClient = new QueryClient();

const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { user, loading, isReady } = useAuth();
  if (!isReady || loading) {
    return (
      <div className="flex items-center justify-center min-h-[100dvh] bg-background">
        <div className="h-8 w-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }
  if (!user) return <Navigate to="/auth" />;
  return <>{children}</>;
};

const ProtectedWithLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <ProtectedRoute>
      <AppLayout>
        <SubscriptionGuard>{children}</SubscriptionGuard>
      </AppLayout>
    </ProtectedRoute>
  );
};

const AdminRoute = ({ children }: { children: React.ReactNode }) => {
  return (
    <ProtectedRoute>
      <AdminLayout>{children}</AdminLayout>
    </ProtectedRoute>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <LanguageProvider>
    <ThemeProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <AuthProvider>
            <ScrollToTop />
            <MobileBackHandler />
            <PageViewTracker />
            <ErrorBoundary>
              <Routes>
                <Route path="/" element={<Index />} />
                <Route path="/auth" element={<Auth />} />
                <Route path="/setup" element={<ProtectedRoute><ExamSetup /></ProtectedRoute>} />
                <Route path="/dashboard" element={<ProtectedWithLayout><Dashboard /></ProtectedWithLayout>} />
                <Route path="/my-exams" element={<ProtectedWithLayout><MyExams /></ProtectedWithLayout>} />
                <Route path="/today" element={<ProtectedWithLayout><TodayProgress /></ProtectedWithLayout>} />
                <Route path="/profile" element={<ProtectedWithLayout><Profile /></ProtectedWithLayout>} />
                <Route path="/bookmarks" element={<ProtectedWithLayout><Bookmarks /></ProtectedWithLayout>} />
                <Route path="/history" element={<ProtectedWithLayout><StudyHistory /></ProtectedWithLayout>} />
                <Route path="/stats" element={<ProtectedWithLayout><Stats /></ProtectedWithLayout>} />
                <Route path="/mock-test" element={<ProtectedWithLayout><MockTestPage /></ProtectedWithLayout>} />
                <Route path="/flashcards" element={<ProtectedWithLayout><Flashcards /></ProtectedWithLayout>} />
                <Route path="/doubt-solver" element={<ProtectedWithLayout><DoubtSolver /></ProtectedWithLayout>} />
                <Route path="/premium" element={<ProtectedWithLayout><Premium /></ProtectedWithLayout>} />
                <Route path="/premium/history" element={<ProtectedWithLayout><PremiumHistory /></ProtectedWithLayout>} />
                <Route path="/referrals" element={<ProtectedWithLayout><Referrals /></ProtectedWithLayout>} />
                {/* Public pages - no auth required */}
                <Route path="/privacy-policy" element={<PrivacyPolicy />} />
                <Route path="/terms" element={<Terms />} />
                <Route path="/refund-policy" element={<RefundPolicy />} />
                <Route path="/copyright" element={<CopyrightPage />} />
                <Route path="/faq" element={<FAQ />} />
                <Route path="/contact" element={<ContactUs />} />
                <Route path="/reset-password" element={<ResetPassword />} />
                <Route path="/press" element={<PressKit />} />
                <Route path="/how-to-use" element={<HowToUse />} />
                {/* Admin Routes */}
                <Route path="/admin" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
                <Route path="/admin/users" element={<AdminRoute><AdminUsers /></AdminRoute>} />
                <Route path="/admin/syllabi" element={<AdminRoute><AdminSyllabi /></AdminRoute>} />
                <Route path="/admin/exams" element={<AdminRoute><AdminExams /></AdminRoute>} />
                <Route path="/admin/notifications" element={<AdminRoute><AdminNotifications /></AdminRoute>} />
                <Route path="/admin/analytics" element={<AdminRoute><AdminAnalytics /></AdminRoute>} />
                <Route path="/admin/payments" element={<AdminRoute><AdminPayments /></AdminRoute>} />
                <Route path="/admin/visitors" element={<AdminRoute><AdminVisitors /></AdminRoute>} />
                <Route path="/admin/guard-audit" element={<AdminRoute><AdminGuardAudit /></AdminRoute>} />
                <Route path="/admin/ai-usage" element={<AdminRoute><AdminAIUsage /></AdminRoute>} />
                <Route path="/admin/growth-metrics" element={<AdminRoute><GrowthMetrics /></AdminRoute>} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </ErrorBoundary>
            <InstallPWA />
            <InstallRequiredModal />
            <PWAUpdatePrompt />
          </AuthProvider>
        </BrowserRouter>
      </TooltipProvider>
    </ThemeProvider>
    </LanguageProvider>
  </QueryClientProvider>
);

export default App;
