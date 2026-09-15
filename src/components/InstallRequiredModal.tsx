import { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Download, Share2, Zap, Bell, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const SNOOZE_KEY = "pwa-install-modal-snoozed-until";
const SNOOZE_HOURS = 24;

// Routes where we should NOT show the install enforcement modal
const EXCLUDED_PATHS = [
  "/",
  "/auth",
  "/reset-password",
  "/privacy-policy",
  "/terms",
  "/refund-policy",
  "/copyright",
  "/faq",
  "/contact",
  "/press",
  "/how-to-use",
];

const InstallRequiredModal = () => {
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isIOS, setIsIOS] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);
  const [showManual, setShowManual] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as any).standalone === true;
    setIsStandalone(standalone);

    const ua = window.navigator.userAgent;
    const ios = /iPad|iPhone|iPod/.test(ua) && !(window as any).MSStream;
    setIsIOS(ios);

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handler);

    const onInstalled = () => {
      setOpen(false);
      setIsStandalone(true);
    };
    window.addEventListener("appinstalled", onInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", handler);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  useEffect(() => {
    if (isStandalone) {
      setOpen(false);
      return;
    }
    if (EXCLUDED_PATHS.includes(location.pathname)) {
      setOpen(false);
      return;
    }

    // Respect snooze
    const snoozedUntil = localStorage.getItem(SNOOZE_KEY);
    if (snoozedUntil && Date.now() < parseInt(snoozedUntil, 10)) {
      return;
    }

    // Show after slight delay so it doesn't flash on every nav
    const t = setTimeout(() => setOpen(true), 600);
    return () => clearTimeout(t);
  }, [location.pathname, isStandalone]);

  const handleInstall = async () => {
    if (deferredPrompt) {
      try {
        await deferredPrompt.prompt();
        const { outcome } = await deferredPrompt.userChoice;
        if (outcome === "accepted") {
          setOpen(false);
        }
        setDeferredPrompt(null);
      } catch {
        setShowManual(true);
      }
    } else {
      setShowManual(true);
    }
  };

  const handleSnooze = () => {
    const until = Date.now() + SNOOZE_HOURS * 60 * 60 * 1000;
    localStorage.setItem(SNOOZE_KEY, String(until));
    setOpen(false);
  };

  if (isStandalone) return null;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[200] bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-3"
        >
          <motion.div
            initial={{ y: 60, scale: 0.96, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            exit={{ y: 60, scale: 0.96, opacity: 0 }}
            transition={{ type: "spring", damping: 24, stiffness: 280 }}
            className="bg-card rounded-3xl w-full max-w-md shadow-2xl border border-border overflow-hidden"
          >
            {/* Header */}
            <div className="gradient-primary p-5 text-center text-primary-foreground relative">
              <motion.div
                animate={{ y: [0, -6, 0] }}
                transition={{ repeat: Infinity, duration: 2 }}
                className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-white/20 backdrop-blur-sm mb-2"
              >
                <Download className="h-7 w-7 stroke-[2.5]" />
              </motion.div>
              <h2 className="text-xl font-display font-black">Install StudyPlanner+</h2>
              <p className="text-xs opacity-90 mt-1">
                Get the full app experience — works like a native app
              </p>
            </div>

            {/* Body */}
            {!showManual ? (
              <div className="p-5 space-y-3">
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="bg-primary/5 rounded-xl p-3">
                    <Zap className="h-5 w-5 text-primary mx-auto mb-1" />
                    <p className="text-[10px] font-bold">Faster</p>
                  </div>
                  <div className="bg-accent/5 rounded-xl p-3">
                    <Bell className="h-5 w-5 text-accent mx-auto mb-1" />
                    <p className="text-[10px] font-bold">Reminders</p>
                  </div>
                  <div className="bg-secondary/5 rounded-xl p-3">
                    <WifiOff className="h-5 w-5 text-secondary mx-auto mb-1" />
                    <p className="text-[10px] font-bold">Offline-ready</p>
                  </div>
                </div>

                <p className="text-xs text-muted-foreground text-center leading-relaxed">
                  You're using the browser version. Install the app on your home screen for a smoother, distraction-free study experience.
                </p>

                <div className="space-y-2 pt-1">
                  <Button
                    onClick={handleInstall}
                    className="w-full h-11 gradient-primary text-base font-bold rounded-xl gap-2"
                  >
                    <Download className="h-4 w-4 stroke-[2.5]" />
                    {deferredPrompt ? "Install App Now" : "Show Install Steps"}
                  </Button>
                  <Button
                    onClick={handleSnooze}
                    variant="ghost"
                    className="w-full h-9 text-xs text-muted-foreground"
                  >
                    Continue in browser (remind me later)
                  </Button>
                </div>
              </div>
            ) : (
              <div className="p-5 space-y-3">
                <div className="flex items-center gap-2">
                  <Share2 className="h-5 w-5 text-primary" />
                  <h3 className="font-bold text-sm">How to Install</h3>
                </div>
                {isIOS ? (
                  <ol className="text-sm text-muted-foreground space-y-2 list-decimal list-inside bg-muted/50 rounded-xl p-3">
                    <li>Tap the <b>Share</b> button at the bottom of Safari</li>
                    <li>Scroll down and tap <b>"Add to Home Screen"</b></li>
                    <li>Tap <b>Add</b> in the top-right</li>
                  </ol>
                ) : (
                  <ol className="text-sm text-muted-foreground space-y-2 list-decimal list-inside bg-muted/50 rounded-xl p-3">
                    <li>Tap the <b>⋮ menu</b> (top-right of your browser)</li>
                    <li>Tap <b>"Install app"</b> or <b>"Add to Home Screen"</b></li>
                    <li>Confirm to install</li>
                  </ol>
                )}
                <Button onClick={handleSnooze} className="w-full h-10 rounded-xl">
                  Got it
                </Button>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default InstallRequiredModal;
