import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

const VISITOR_KEY = "spp_visitor_id";

const getVisitorId = (): string => {
  try {
    let id = localStorage.getItem(VISITOR_KEY);
    if (!id) {
      id = (crypto as any).randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      localStorage.setItem(VISITOR_KEY, id);
    }
    return id;
  } catch {
    return `anon-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  }
};

const PageViewTracker = () => {
  const location = useLocation();
  const { user } = useAuth();
  const lastTracked = useRef<string>("");

  useEffect(() => {
    // Don't track admin routes
    if (location.pathname.startsWith("/admin")) return;

    const key = `${location.pathname}|${user?.id || "anon"}`;
    if (lastTracked.current === key) return;
    lastTracked.current = key;

    const visitorId = getVisitorId();
    supabase
      .from("page_views")
      .insert({
        visitor_id: visitorId,
        path: location.pathname,
        user_id: user?.id || null,
        referrer: document.referrer || null,
        user_agent: navigator.userAgent.slice(0, 300),
      })
      .then(({ error }) => {
        if (error) console.warn("page_view track error:", error.message);
      });
  }, [location.pathname, user?.id]);

  return null;
};

export default PageViewTracker;
