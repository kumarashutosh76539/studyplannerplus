import React, { createContext, useContext, useEffect, useState, useRef } from "react";
import { User, Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  isReady: boolean;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  session: null,
  loading: true,
  isReady: false,
  signOut: async () => {},
});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isReady, setIsReady] = useState(false);
  const initializedRef = useRef(false);

  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;

    let active = true;
    let authEventReceived = false;
    let restoreSettled = false;

    // 1. Set up listener FIRST (before getSession) to catch all events
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, newSession) => {
        if (!active) return;
        authEventReceived = true;
        restoreSettled = true;
        setSession(newSession);
        setUser(newSession?.user ?? null);
        setIsReady(true);
      }
    );

    // 2. Then restore session from storage. Never leave the app behind a
    // permanent loading screen if storage or the auth network request stalls.
    const restoreTimeout = window.setTimeout(() => {
      if (active && !authEventReceived) {
        restoreSettled = true;
        setIsReady(true);
      }
    }, 8_000);
    supabase.auth.getSession().then(({ data: { session: restored } }) => {
      window.clearTimeout(restoreTimeout);
      // A newer SIGNED_IN/SIGNED_OUT event must never be overwritten by the
      // result of the session lookup that started when the app mounted. Also
      // ignore a result that arrives after the timeout released the UI.
      if (!active || authEventReceived || restoreSettled) return;
      restoreSettled = true;
      setSession(restored);
      setUser(restored?.user ?? null);
      setIsReady(true);
    }).catch(() => {
      window.clearTimeout(restoreTimeout);
      if (!active || authEventReceived || restoreSettled) return;
      restoreSettled = true;
      setSession(null);
      setUser(null);
      setIsReady(true);
    });

    return () => {
      active = false;
      window.clearTimeout(restoreTimeout);
      subscription.unsubscribe();
    };
  }, []);

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  const loading = !isReady;

  return (
    <AuthContext.Provider value={{ user, session, loading, isReady, signOut }}>
      {children}
    </AuthContext.Provider>
  );
};
