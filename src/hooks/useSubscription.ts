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

const TRIAL_DAYS = 5;
const SUB_STORAGE_PREFIX = "studyplanner_sub_";

function getStoredSubscription(userId: string): Subscription | null {
  try {
    const raw = localStorage.getItem(`${SUB_STORAGE_PREFIX}${userId}`);
    if (!raw) return null;
    return JSON.parse(raw) as Subscription;
  } catch {
    return null;
  }
}

function saveStoredSubscription(userId: string, sub: Subscription) {
  try {
    localStorage.setItem(`${SUB_STORAGE_PREFIX}${userId}`, JSON.stringify(sub));
  } catch {
    // ignore
  }
}

// Module-level cache to prevent multiple fetches across hook instances
let cachedSub: Subscription | null = null;
let cachedUserId: string | null = null;
let fetchPromise: Promise<void> | null = null;

export function useSubscription() {
  const { user, isReady } = useAuth();
  const initialSub = (cachedUserId === user?.id && cachedSub) || (user ? getStoredSubscription(user.id) : null);
  if (initialSub && !cachedSub) {
    cachedSub = initialSub;
    cachedUserId = user?.id || null;
  }
  const hasCache = !!initialSub;
  const [subscription, setSubscription] = useState<Subscription | null>(initialSub);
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
        const stored = getStoredSubscription(user.id);
        const { data, error } = await supabase
          .from("subscriptions")
          .select("*")
          .eq("user_id", user.id)
          .maybeSingle();

        // Handle database permission errors (e.g. 42501 has_role RLS restriction) gracefully
        if (error) {
          const isPermissionErr =
            error.code === "42501" ||
            error.message?.includes("has_role") ||
            error.message?.includes("permission denied");

          if (isPermissionErr) {
            // DB RLS policy has a permission restriction on has_role; fallback smoothly to localStorage
            let fallback = stored;
            if (!fallback) {
              const trialEnd = new Date();
              trialEnd.setDate(trialEnd.getDate() + TRIAL_DAYS);
              fallback = {
                id: `local-trial-${user.id.slice(0, 8)}`,
                user_id: user.id,
                plan: "trial",
                status: "trial",
                trial_ends_at: trialEnd.toISOString(),
                starts_at: new Date().toISOString(),
                ends_at: null,
                payment_id: null,
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString(),
              };
              saveStoredSubscription(user.id, fallback);
            }

            // Check expiry on fallback
            const now = new Date();
            let effectiveStatus = fallback.status;
            if (fallback.status === "trial" && fallback.trial_ends_at && new Date(fallback.trial_ends_at) < now) {
              effectiveStatus = "expired";
            } else if (fallback.status === "active" && fallback.ends_at && new Date(fallback.ends_at) < now) {
              effectiveStatus = "expired";
            }
            fallback = { ...fallback, status: effectiveStatus };

            cachedSub = fallback;
            cachedUserId = user.id;
            setSubscription(fallback);
            return;
          }

          throw error;
        }

        if (!data) {
          if (stored) {
            cachedSub = stored;
            cachedUserId = user.id;
            setSubscription(stored);
            return;
          }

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
            // Likely an RLS block or race — construct resilient local trial
            const fallback: Subscription = {
              id: `local-trial-${user.id.slice(0, 8)}`,
              user_id: user.id,
              plan: "trial",
              status: "trial",
              trial_ends_at: trialEnd.toISOString(),
              starts_at: new Date().toISOString(),
              ends_at: null,
              payment_id: null,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            };
            saveStoredSubscription(user.id, fallback);
            cachedSub = fallback;
          } else {
            cachedSub = newSub as Subscription;
            saveStoredSubscription(user.id, cachedSub);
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
          saveStoredSubscription(user.id, cachedSub);
        }

        cachedUserId = user.id;
        setSubscription(cachedSub);
      } catch (e: any) {
        const isPermissionErr =
          e?.code === "42501" ||
          e?.message?.includes("has_role") ||
          e?.message?.includes("permission denied");

        if (!isPermissionErr) {
          console.warn("Subscription fetch warning:", e?.message || e);
        }

        // Resilient fallback: grant trial access in memory & localStorage if DB/RLS query fails so user isn't locked out
        if (!cachedSub && user) {
          const stored = getStoredSubscription(user.id);
          if (stored) {
            cachedSub = stored;
          } else {
            const trialEnd = new Date();
            trialEnd.setDate(trialEnd.getDate() + TRIAL_DAYS);
            cachedSub = {
              id: `fallback-trial-${user.id.slice(0, 8)}`,
              user_id: user.id,
              plan: "trial",
              status: "trial",
              trial_ends_at: trialEnd.toISOString(),
              starts_at: new Date().toISOString(),
              ends_at: null,
              payment_id: null,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            };
            saveStoredSubscription(user.id, cachedSub);
          }
          cachedUserId = user.id;
          setSubscription(cachedSub);
        }
      } finally {
        setLoading(false);
      }
    };

    fetchPromise = doFetch();
    try {
      await fetchPromise;
    } finally {
      fetchPromise = null;
    }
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
    void (async () => {
      try {
        const { data, error } = await supabase
          .from("payment_requests")
          .select("id")
          .eq("user_id", user.id)
          .eq("status", "pending")
          .limit(1);
        if (error) return;
        setHasPendingPayment((data?.length || 0) > 0);
      } catch {
        setHasPendingPayment(false);
      }
    })();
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
