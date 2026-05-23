import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { toast } from "@/hooks/use-toast";

// Root/tab-level routes — pressing back here should NOT leave the app silently.
// Instead, show a "Press back again to exit" prompt (Android-app feel).
const ROOT_PATHS = new Set<string>([
  "/",
  "/dashboard",
  "/today",
  "/my-exams",
  "/stats",
  "/profile",
  "/bookmarks",
  "/mock-test",
  "/flashcards",
  "/doubt-solver",
  "/premium",
]);

const isStandalone = () =>
  typeof window !== "undefined" &&
  (window.matchMedia?.("(display-mode: standalone)").matches ||
    // iOS Safari
    (window.navigator as any).standalone === true);

const MobileBackHandler = () => {
  const location = useLocation();
  const lastBackAt = useRef<number>(0);

  // Whenever we land on a root path, push a sentinel state so the first
  // hardware-back press fires popstate while keeping us on the same page.
  useEffect(() => {
    if (!isStandalone()) return;
    if (!ROOT_PATHS.has(location.pathname)) return;
    window.history.pushState({ __exitGuard: true }, "");
  }, [location.pathname]);

  useEffect(() => {
    if (!isStandalone()) return;

    const onPopState = () => {
      if (!ROOT_PATHS.has(window.location.pathname)) return;

      const now = Date.now();
      if (now - lastBackAt.current < 2000) {
        // User pressed back twice quickly → actually leave the app.
        // In a TWA/PWA this closes the app; in a tab it falls back to history.
        try {
          window.close();
        } catch {
          /* noop */
        }
        return;
      }

      lastBackAt.current = now;
      // Re-push sentinel so we stay on the same page.
      window.history.pushState({ __exitGuard: true }, "");
      toast({
        title: "Press back again to exit",
        duration: 2000,
      });
    };

    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  return null;
};

export default MobileBackHandler;
