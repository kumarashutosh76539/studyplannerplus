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

    // 1. Set up listener FIRST (before getSession) to catch all events
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, newSession) => {
        setSession(newSession);
        setUser(newSession?.user ?? null);
        // Mark ready on any auth event if not already
        setIsReady(true);
      }
    );

    // 2. Then restore session from storage. Never leave the app behind a
    // permanent loading screen if storage or the auth network request stalls.
    const restoreTimeout = window.setTimeout(() => setIsReady(true), 8_000);
    supabase.auth.getSession().then(({ data: { session: restored } }) => {
      window.clearTimeout(restoreTimeout);
      setSession(restored);
      setUser(restored?.user ?? null);
      setIsReady(true);
    }).catch(() => {
      window.clearTimeout(restoreTimeout);
      setSession(null);
      setUser(null);
      setIsReady(true);
    });

    return () => {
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
