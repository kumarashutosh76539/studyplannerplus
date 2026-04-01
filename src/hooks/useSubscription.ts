import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

export type PlanType = "trial" | "monthly" | "quarterly" | "yearly";
export type SubStatus = "trial" | "active" | "expired" | "cancelled";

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
  monthly: { label: "Monthly", price: 49, duration: "1 Month", days: 30 },
  quarterly: { label: "Quarterly", price: 149, duration: "3 Months", days: 90, save: "₹49 saved" },
  yearly: { label: "Yearly", price: 399, duration: "12 Months", days: 365, save: "₹189 saved" },
} as const;

const TRIAL_DAYS = 3;

export function useSubscription() {
  const { user } = useAuth();
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchSubscription = useCallback(async () => {
    if (!user) { setLoading(false); return; }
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
          .single();
        
        if (insertErr) throw insertErr;
        setSubscription(newSub as Subscription);
      } else {
        // Check if trial/subscription expired
        const now = new Date();
        if (data.status === "trial" && data.trial_ends_at && new Date(data.trial_ends_at) < now) {
          await supabase
            .from("subscriptions")
            .update({ status: "expired" })
            .eq("id", data.id);
          setSubscription({ ...data, status: "expired" } as Subscription);
        } else if (data.status === "active" && data.ends_at && new Date(data.ends_at) < now) {
          await supabase
            .from("subscriptions")
            .update({ status: "expired" })
            .eq("id", data.id);
          setSubscription({ ...data, status: "expired" } as Subscription);
        } else {
          setSubscription(data as Subscription);
        }
      }
    } catch (e) {
      console.error("Subscription error:", e);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => { fetchSubscription(); }, [fetchSubscription]);

  const isPremium = subscription?.status === "active" || subscription?.status === "trial";
  
  const isTrialActive = subscription?.status === "trial" && 
    subscription?.trial_ends_at && 
    new Date(subscription.trial_ends_at) > new Date();

  const trialDaysLeft = isTrialActive && subscription?.trial_ends_at
    ? Math.max(0, Math.ceil((new Date(subscription.trial_ends_at).getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
    : 0;

  const isExpired = subscription?.status === "expired";

  return {
    subscription,
    loading,
    isPremium,
    isTrialActive,
    trialDaysLeft,
    isExpired,
    refetch: fetchSubscription,
  };
}
