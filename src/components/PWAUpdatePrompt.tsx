import { useEffect, useState } from "react";
import { registerSW } from "virtual:pwa-register";
import { RefreshCw, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/contexts/LanguageContext";

const PWAUpdatePrompt = () => {
  const { t } = useLanguage();
  const [needRefresh, setNeedRefresh] = useState(false);
  const [updateSW, setUpdateSW] = useState<((reload?: boolean) => Promise<void>) | null>(null);

  useEffect(() => {
    // Don't register in iframe/preview
    const isInIframe = (() => {
      try { return window.self !== window.top; } catch { return true; }
    })();
    const isPreviewHost =
      window.location.hostname.includes("id-preview--") ||
      window.location.hostname.includes("lovableproject.com");
    if (isInIframe || isPreviewHost) return;

    const update = registerSW({
      onNeedRefresh() {
        setNeedRefresh(true);
      },
      onRegisteredSW(_swUrl, registration) {
        // Check for new version every 30 minutes
        if (registration) {
          setInterval(() => {
            registration.update().catch(() => {});
          }, 30 * 60 * 1000);
        }
      },
    });
    setUpdateSW(() => update);
  }, []);

  if (!needRefresh) return null;

  return (
    <div
      className="fixed left-1/2 -translate-x-1/2 z-[100] w-[calc(100%-2rem)] max-w-sm animate-slide-in-bottom"
      style={{ bottom: "calc(env(safe-area-inset-bottom, 0px) + 80px)" }}
    >
      <div className="bg-card border border-border/60 rounded-2xl shadow-2xl p-4 flex items-center gap-3 backdrop-blur-xl">
        <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
          <RefreshCw className="h-5 w-5 text-primary" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold leading-tight">
            {t("New version available", "नया संस्करण उपलब्ध है")}
          </p>
          <p className="text-[11px] text-muted-foreground leading-tight mt-0.5">
            {t("Update to get the latest features", "नवीनतम सुविधाओं के लिए अपडेट करें")}
          </p>
        </div>
        <Button
          size="sm"
          className="h-9 px-3 rounded-xl font-bold gradient-primary flex-shrink-0"
          onClick={() => updateSW?.(true)}
        >
          {t("Update", "अपडेट")}
        </Button>
        <button
          onClick={() => setNeedRefresh(false)}
          className="h-7 w-7 rounded-lg hover:bg-muted flex items-center justify-center flex-shrink-0"
          aria-label="Dismiss"
        >
          <X className="h-4 w-4 text-muted-foreground" />
        </button>
      </div>
    </div>
  );
};

export default PWAUpdatePrompt;
