import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useSubscription } from "@/hooks/useSubscription";
import { Crown, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import ExpiredTrialLockScreen from "@/components/ExpiredTrialLockScreen";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

type GuardDecision =
  | "allowed"
  | "allowed_public_route"
  | "verified_valid"
  | "blocked_expired"
  | "blocked_pending_payment"
  | "blocked_premium_required";

// Throttle: don't spam log on every re-render — at most one entry per
// (decision + path) per minute per session.
const recentLogKey = (d: string, p: string) => `${d}|${p}`;
const recentLogTimestamps = new Map<string, number>();

async function logGuardDecision(params: {
  userId: string;
  decision: GuardDecision;
  status: string | null | undefined;
  plan: string | null | undefined;
  trialEndsAt: string | null | undefined;
  endsAt: string | null | undefined;
  path: string;
}) {
  const key = recentLogKey(params.decision, params.path);
  const now = Date.now();
  const last = recentLogTimestamps.get(key) || 0;
  if (now - last < 60_000) return;
  recentLogTimestamps.set(key, now);
  // Guard audit logging is server-side only (writes from client are not permitted by RLS).
  // This is intentionally a no-op on the client; edge functions write authoritative entries.
  void params;
}


// Routes always accessible even when trial expired / not premium
const ALLOWED_WHEN_EXPIRED = [
  "/premium",
  "/premium/history",
  "/profile",
  "/contact",
  "/privacy-policy",
  "/terms",
  "/refund-policy",
  "/faq",
];

const SubscriptionGuard = ({ children }: { children: React.ReactNode }) => {
  const { isPremium, loading, isExpired, hasPendingPayment, subscription, refetch } = useSubscription();
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  // Real-time verification: before showing any premium-required/expired screen,
  // re-check the DB directly to make sure we're not blocking on stale cache.
  const [verifying, setVerifying] = useState(false);
  const [verifiedValid, setVerifiedValid] = useState(false);

  const isAllowedRoute = ALLOWED_WHEN_EXPIRED.some(
    (p) => location.pathname === p || location.pathname.startsWith(p + "/")
  );
  const wouldBlock = !loading && !!subscription && !isPremium && !isAllowedRoute;

  useEffect(() => {
    if (!wouldBlock || !user) {
      setVerifiedValid(false);
      return;
    }
    let cancelled = false;
    setVerifying(true);
    (async () => {
      let targetSub: any = subscription;
      try {
        const { data, error } = await supabase
          .from("subscriptions")
          .select("status, plan, trial_ends_at, ends_at")
          .eq("user_id", user.id)
          .maybeSingle();
        if (!error && data) {
          targetSub = data;
        }
      } catch {
        // Fall back to hook subscription
      }
      if (cancelled) return;
      const now = Date.now();
      const trialValid =
        targetSub?.plan === "trial" &&
        targetSub?.trial_ends_at &&
        new Date(targetSub.trial_ends_at).getTime() > now;
      const activeValid =
        targetSub?.status === "active" &&
        (!targetSub?.ends_at || new Date(targetSub.ends_at).getTime() > now);
      if (trialValid || activeValid) {
        setVerifiedValid(true);
        // Sync cache with truth if we received valid fresh data
        if (targetSub !== subscription) {
          refetch();
        }
      } else {
        setVerifiedValid(false);
      }
      setVerifying(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [wouldBlock, user?.id, refetch]);

  // Compute decision once so we can both render and log it consistently.
  let decision: GuardDecision | null = null;
  if (!loading && !!subscription) {
    if (verifiedValid) decision = "verified_valid";
    else if (isPremium) decision = "allowed";
    else if (isAllowedRoute) decision = "allowed_public_route";
    else if (isExpired) decision = "blocked_expired";
    else if (hasPendingPayment) decision = "blocked_pending_payment";
    else decision = "blocked_premium_required";
  }

  const lastLoggedRef = useRef<string | null>(null);
  useEffect(() => {
    if (!decision || !user) return;
    const sig = `${decision}|${location.pathname}`;
    if (lastLoggedRef.current === sig) return;
    lastLoggedRef.current = sig;
    logGuardDecision({
      userId: user.id,
      decision,
      status: subscription?.status,
      plan: subscription?.plan,
      trialEndsAt: subscription?.trial_ends_at,
      endsAt: subscription?.ends_at,
      path: location.pathname,
    });
  }, [decision, user?.id, location.pathname, subscription?.status, subscription?.plan, subscription?.trial_ends_at, subscription?.ends_at]);

  // Only the active request is a loading state. The subscription hook always
  // supplies a safe account fallback after a failed or missing lookup, so a
  // null result must not leave returning users behind a permanent spinner.
  if (loading || (wouldBlock && verifying)) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="h-8 w-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!subscription) {
    return <>{children}</>;
  }

  if (decision === "verified_valid" || decision === "allowed" || decision === "allowed_public_route") {
    return <>{children}</>;
  }

  if (decision === "blocked_expired") {
    return (
      <ExpiredTrialLockScreen
        pendingPayment={hasPendingPayment}
        trialEndsAt={subscription.trial_ends_at}
      />
    );
  }

  if (decision === "blocked_pending_payment") {
    return (
      <div className="p-4 max-w-md mx-auto mt-8">
        <Card className="border-yellow-500/30">
          <CardContent className="p-6 text-center space-y-4">
            <Crown className="h-12 w-12 text-yellow-500 mx-auto" />
            <h2 className="text-xl font-bold">Payment Under Review</h2>
            <p className="text-sm text-muted-foreground">
              Your premium will activate as soon as the payment is verified.
            </p>
            <Button onClick={() => navigate("/premium/history")} variant="outline" className="w-full">
              View Payment Status
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (decision === "blocked_premium_required") {
    return (
      <div className="p-4 max-w-md mx-auto mt-8">
        <Card className="border-primary/30">
          <CardContent className="p-6 text-center space-y-4">
            <Lock className="h-12 w-12 text-primary mx-auto" />
            <h2 className="text-xl font-bold">Premium Required</h2>
            <p className="text-sm text-muted-foreground">
              This feature requires an active Premium subscription.
            </p>
            <Button onClick={() => navigate("/premium")} className="w-full gap-2">
              <Crown className="h-4 w-4" /> Upgrade to Premium
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return <>{children}</>;
};

export default SubscriptionGuard;

