import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Download, X, Share2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useLocation } from "react-router-dom";

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const InstallPWA = () => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showBanner, setShowBanner] = useState(false);
  const [showManualHelp, setShowManualHelp] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const location = useLocation();

  const isLandingPage = location.pathname === "/";

  useEffect(() => {
    const standalone = window.matchMedia('(display-mode: standalone)').matches
      || (window.navigator as any).standalone === true;
    setIsStandalone(standalone);
    if (standalone) return;

    const ua = window.navigator.userAgent;
    const ios = /iPad|iPhone|iPod/.test(ua) && !(window as any).MSStream;
    setIsIOS(ios);

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  useEffect(() => {
    if (isStandalone) {
      setShowBanner(false);
      return;
    }
    // On landing page: always show, immediately, ignoring dismiss state
    if (isLandingPage) {
      setShowBanner(true);
      return;
    }
    const dismissed = localStorage.getItem("pwa-install-dismissed");
    if (dismissed) return;

    if (deferredPrompt || isIOS) {
      const timer = setTimeout(() => setShowBanner(true), 1500);
      return () => clearTimeout(timer);
    }

    const fallbackTimer = setTimeout(() => {
      if (!deferredPrompt && !isIOS) {
        setShowBanner(true);
      }
    }, 4000);
    return () => clearTimeout(fallbackTimer);
  }, [deferredPrompt, isStandalone, isLandingPage, isIOS]);

  const handleInstall = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === "accepted") setShowBanner(false);
      setDeferredPrompt(null);
    } else {
      // No native prompt available — show manual instructions
      setShowManualHelp(true);
    }
  };

  const handleDismiss = () => {
    setShowBanner(false);
    setShowManualHelp(false);
    localStorage.setItem("pwa-install-dismissed", "true");
  };

  if (isStandalone) return null;

  return (
    <>
      <AnimatePresence>
        {showBanner && (
          <motion.div
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
            className={`fixed z-[60] left-3 right-3 mx-auto ${isLandingPage ? 'max-w-md md:bottom-6 bottom-4' : 'max-w-sm md:bottom-4'}`}
            style={isLandingPage ? { bottom: 'calc(16px + env(safe-area-inset-bottom, 0px))' } : { bottom: 'calc(72px + env(safe-area-inset-bottom, 0px))' }}
          >
            <div className={`gradient-primary rounded-2xl shadow-2xl flex items-center gap-3 ${isLandingPage ? 'p-5' : 'p-3.5'}`}>
              <div className={`flex-shrink-0 bg-white/20 rounded-xl flex items-center justify-center ${isLandingPage ? 'w-12 h-12' : 'w-9 h-9'}`}>
                <Download className={`text-primary-foreground stroke-[2.5] ${isLandingPage ? 'h-6 w-6' : 'h-4 w-4'}`} />
              </div>
              <div className="flex-1 min-w-0">
                <p className={`font-bold text-primary-foreground ${isLandingPage ? 'text-base' : 'text-sm'}`}>Install App</p>
                <p className={`text-primary-foreground/80 ${isLandingPage ? 'text-xs' : 'text-[11px]'}`}>
                  {isIOS ? "Add to Home Screen" : "Quick access from home screen"}
                </p>
              </div>
              <Button
                size={isLandingPage ? "default" : "sm"}
                onClick={handleInstall}
                className={`bg-white text-primary hover:bg-white/90 font-bold flex-shrink-0 rounded-xl active:scale-95 ${isLandingPage ? 'h-11 px-5 text-sm' : 'h-8 text-xs'}`}
              >
                <Download className="h-4 w-4 stroke-[2.5]" />
                Install
              </Button>
              <button
                onClick={handleDismiss}
                aria-label="Dismiss"
                className={`text-primary-foreground/60 hover:text-primary-foreground p-1 flex-shrink-0 ${isLandingPage ? '' : ''}`}
              >
                <X className={isLandingPage ? "h-5 w-5" : "h-4 w-4"} />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showManualHelp && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-black/60 flex items-center justify-center p-4"
            onClick={() => setShowManualHelp(false)}
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="bg-card rounded-2xl p-5 max-w-sm w-full shadow-2xl border"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-2 mb-3">
                <Share2 className="h-5 w-5 text-primary" />
                <h3 className="font-bold">How to Install</h3>
              </div>
              {isIOS ? (
                <ol className="text-sm text-muted-foreground space-y-2 list-decimal list-inside">
                  <li>Tap the <b>Share</b> button at the bottom of Safari</li>
                  <li>Scroll down and tap <b>"Add to Home Screen"</b></li>
                  <li>Tap <b>Add</b> in the top-right</li>
                </ol>
              ) : (
                <ol className="text-sm text-muted-foreground space-y-2 list-decimal list-inside">
                  <li>Tap the <b>⋮ menu</b> (top-right of browser)</li>
                  <li>Tap <b>"Install app"</b> or <b>"Add to Home Screen"</b></li>
                  <li>Confirm to install</li>
                </ol>
              )}
              <Button onClick={handleDismiss} className="w-full mt-4">Got it</Button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default InstallPWA;
