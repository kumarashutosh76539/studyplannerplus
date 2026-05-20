import { useState, useEffect, useCallback, useRef } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

export type PlanType = "trial" | "monthly" | "quarterly" | "yearly";
export type SubStatus = "trial" | "active" | "expired" | "cancelled" | "pending";

export interface Subscription {
  id: string;
  user_id: string;
  plan: string;
  status: string;
  trial_ends_at: string | null;
  starts_at: string | null;
  ends_at: string | null;
  payment_id: string | null;
  created_at: string;
  updated_at: string;
}

export const PLANS = {
  monthly: { label: "Monthly", price: 49, duration: "30 Days", days: 30 },
  quarterly: { label: "Quarterly", price: 139, duration: "90 Days", days: 90, save: "₹8 saved" },
  yearly: { label: "Yearly", price: 499, duration: "365 Days", days: 365, save: "₹89 saved" },
} as const;

const TRIAL_DAYS = 7;

// Module-level cache to prevent multiple fetches across hook instances
let cachedSub: Subscription | null = null;
let cachedUserId: string | null = null;
let fetchPromise: Promise<void> | null = null;

export function useSubscription() {
  const { user, isReady } = useAuth();
  const hasCache = cachedUserId === user?.id && !!cachedSub;
  const [subscription, setSubscription] = useState<Subscription | null>(hasCache ? cachedSub : null);
  // Skip the initial spinner when cache is already warm — avoids flicker on every navigation.
  const [loading, setLoading] = useState(!hasCache);
  const hasExpiredRef = useRef(false);

  const fetchSubscription = useCallback(async () => {
    if (!user) {
      cachedSub = null;
      cachedUserId = null;
      setSubscription(null);
      setLoading(false);
      return;
    }

    // If another instance is already fetching for this user, wait for it
    if (fetchPromise && cachedUserId === user.id) {
      await fetchPromise;
      setSubscription(cachedSub);
      setLoading(false);
      return;
    }

    const doFetch = async () => {
      try {
        const { data, error } = await supabase
          .from("subscriptions")
          .select("*")
          .eq("user_id", user.id)
          .maybeSingle();

        if (error) throw error;

        if (!data) {
          // Create trial subscription for new users
          const trialEnd = new Date();
          trialEnd.setDate(trialEnd.getDate() + TRIAL_DAYS);

          const { data: newSub, error: insertErr } = await supabase
            .from("subscriptions")
            .insert({
              user_id: user.id,
              plan: "trial",
              status: "trial",
              trial_ends_at: trialEnd.toISOString(),
            })
            .select()
            .maybeSingle();

          if (insertErr || !newSub) {
            // Likely a race (duplicate row) — refetch existing row instead of leaving null
            const { data: existing } = await supabase
              .from("subscriptions")
              .select("*")
              .eq("user_id", user.id)
              .maybeSingle();
            if (existing) {
              cachedSub = existing as Subscription;
            } else {
              // Fallback: synthesize an in-memory trial so the app doesn't lock the user out
              cachedSub = {
                id: "local-trial",
                user_id: user.id,
                plan: "trial",
                status: "trial",
                trial_ends_at: trialEnd.toISOString(),
                starts_at: null,
                ends_at: null,
                payment_id: null,
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString(),
              };
            }
          } else {
            cachedSub = newSub as Subscription;
          }

        } else {
          // Check expiry - compute locally without DB write on every render
          const now = new Date();
          let effectiveStatus = data.status;

          if (data.status === "trial" && data.trial_ends_at && new Date(data.trial_ends_at) < now) {
            effectiveStatus = "expired";
          } else if (data.status === "active" && data.ends_at && new Date(data.ends_at) < now) {
            effectiveStatus = "expired";
          } else if (data.status === "expired" && data.plan === "trial" && data.trial_ends_at && new Date(data.trial_ends_at) > now) {
            // Auto-recover: trial was wrongly marked expired but is still valid
            effectiveStatus = "trial";
            supabase.from("subscriptions").update({ status: "trial" }).eq("id", data.id).then(() => {});
          }
          // "pending" status stays as-is (payment submitted, awaiting admin)

          // Only write to DB once per session if status changed to expired
          if (effectiveStatus === "expired" && data.status !== "expired" && !hasExpiredRef.current) {
            hasExpiredRef.current = true;
            supabase
              .from("subscriptions")
              .update({ status: "expired" })
              .eq("id", data.id)
              .then(() => {});
          }

          cachedSub = { ...data, status: effectiveStatus } as Subscription;
        }

        cachedUserId = user.id;
        setSubscription(cachedSub);
      } catch (e) {
        console.error("Subscription error:", e);
      } finally {
        setLoading(false);
      }
    };

    fetchPromise = doFetch();
    await fetchPromise;
    fetchPromise = null;
  }, [user]);

  useEffect(() => {
    if (!isReady) return;

    // If cached data belongs to a different user, clear it
    if (cachedUserId && cachedUserId !== user?.id) {
      cachedSub = null;
      cachedUserId = null;
      hasExpiredRef.current = false;
    }

    // Use cache only when it matches the CURRENT user
    if (cachedSub && cachedUserId === user?.id) {
      setSubscription(cachedSub);
      setLoading(false);
      return;
    }

    setLoading(true);
    fetchSubscription();
  }, [isReady, user?.id]);

  // Background recheck: every 60s, on tab focus, and right when trial would expire,
  // silently re-fetch from DB so premium/expired status updates without a page refresh.
  useEffect(() => {
    if (!isReady || !user) return;

    const silentRefetch = async () => {
      const prev = cachedSub;
      cachedSub = null;
      await fetchSubscription();
      // If nothing changed, restore previous reference to avoid unnecessary re-renders
      if (
        prev &&
        cachedSub &&
        (cachedSub as Subscription).status === prev.status &&
        (cachedSub as Subscription).trial_ends_at === prev.trial_ends_at &&
        (cachedSub as Subscription).ends_at === prev.ends_at
      ) {
        // identical — no-op
      }
    };

    const intervalId = window.setInterval(silentRefetch, 60_000);

    const onVisibility = () => {
      if (document.visibilityState === "visible") silentRefetch();
    };
    document.addEventListener("visibilitychange", onVisibility);

    // Schedule a recheck exactly at trial expiry time (within next 24h window)
    let expiryTimeoutId: number | undefined;
    const sub = cachedSub;
    const expiryStr = sub?.trial_ends_at || sub?.ends_at;
    if (expiryStr) {
      const ms = new Date(expiryStr).getTime() - Date.now();
      if (ms > 0 && ms < 24 * 60 * 60 * 1000) {
        expiryTimeoutId = window.setTimeout(silentRefetch, ms + 1000);
      }
    }

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", onVisibility);
      if (expiryTimeoutId) window.clearTimeout(expiryTimeoutId);
    };
  }, [isReady, user?.id, subscription?.trial_ends_at, subscription?.ends_at, fetchSubscription]);


  const isPremium = subscription?.status === "active" || subscription?.status === "trial";

  const isTrialActive = subscription?.status === "trial" &&
    subscription?.trial_ends_at &&
    new Date(subscription.trial_ends_at) > new Date();

  const trialDaysLeft = isTrialActive && subscription?.trial_ends_at
    ? Math.max(0, Math.ceil((new Date(subscription.trial_ends_at).getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
    : 0;

  const isExpired = subscription?.status === "expired";
  
  const isPending = subscription?.status === "pending" || false;

  // Check if there's a pending payment request
  const [hasPendingPayment, setHasPendingPayment] = useState(false);
  useEffect(() => {
    if (!user) return;
    supabase
      .from("payment_requests")
      .select("id")
      .eq("user_id", user.id)
      .eq("status", "pending")
      .limit(1)
      .then(({ data }) => {
        setHasPendingPayment((data?.length || 0) > 0);
      });
  }, [user?.id, subscription?.status]);

  const refetch = useCallback(async () => {
    cachedSub = null;
    cachedUserId = null;
    hasExpiredRef.current = false;
    setLoading(true);
    await fetchSubscription();
  }, [fetchSubscription]);

  return {
    subscription,
    loading,
    isPremium,
    isTrialActive,
    trialDaysLeft,
    isExpired,
    isPending,
    hasPendingPayment,
    refetch,
  };
}
