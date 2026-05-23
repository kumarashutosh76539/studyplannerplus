import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { motion } from "framer-motion";
import { Sparkles, Loader2 } from "lucide-react";

interface Quote {
  text: string;
  author: string;
  text_hi?: string | null;
  author_hi?: string | null;
}

const FALLBACK_QUOTES: Quote[] = [
  { text: "Success is the sum of small efforts, repeated day in and day out.", author: "Robert Collier", text_hi: "सफलता रोज़ दोहराए गए छोटे प्रयासों का योग है।", author_hi: "रॉबर्ट कॉलियर" },
  { text: "The secret of getting ahead is getting started.", author: "Mark Twain", text_hi: "आगे बढ़ने का रहस्य है — शुरुआत करना।", author_hi: "मार्क ट्वेन" },
  { text: "Hard work beats talent when talent doesn't work hard.", author: "Tim Notke", text_hi: "जब प्रतिभा मेहनत नहीं करती, तब मेहनत प्रतिभा को हरा देती है।", author_hi: "टिम नोटके" },
  { text: "Discipline is the bridge between goals and accomplishment.", author: "Jim Rohn", text_hi: "अनुशासन लक्ष्यों और उपलब्धि के बीच का पुल है।", author_hi: "जिम रोहन" },
];

const MotivationalQuote = () => {
  const [quote, setQuote] = useState<Quote | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDailyQuote();
  }, []);

  const fetchDailyQuote = async () => {
    try {
      const today = new Date().toISOString().split("T")[0];
      const { data: existing } = await supabase
        .from("daily_quotes" as any)
        .select("text, author, text_hi, author_hi")
        .eq("quote_date", today)
        .maybeSingle();

      if (existing) {
        setQuote(existing as any);
        setLoading(false);
        return;
      }

      const resp = await supabase.functions.invoke("generate-daily-quote");
      if (resp.data && !resp.error) {
        setQuote(resp.data as Quote);
      } else {
        const dayIndex = Math.floor(Date.now() / (1000 * 60 * 60 * 24)) % FALLBACK_QUOTES.length;
        setQuote(FALLBACK_QUOTES[dayIndex]);
      }
    } catch {
      const dayIndex = Math.floor(Date.now() / (1000 * 60 * 60 * 24)) % FALLBACK_QUOTES.length;
      setQuote(FALLBACK_QUOTES[dayIndex]);
    }
    setLoading(false);
  };

  if (loading || !quote) {
    return (
      <Card className="border-0 shadow-sm bg-gradient-to-br from-primary/5 to-accent/5">
        <CardContent className="p-4 flex items-center gap-2">
          <Loader2 className="h-4 w-4 animate-spin text-accent" />
          <span className="text-xs text-muted-foreground">Loading today's inspiration...</span>
        </CardContent>
      </Card>
    );
  }

  return (
    <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.3 }}>
      <Card className="border-0 shadow-sm bg-gradient-to-br from-primary/5 to-accent/5">
        <CardContent className="p-4">
          <div className="flex items-start gap-2.5">
            <Sparkles className="h-4 w-4 text-accent mt-0.5 flex-shrink-0" />
            <div className="space-y-2 min-w-0">
              <div>
                <p className="text-xs italic text-foreground/80 leading-relaxed">"{quote.text}"</p>
                <p className="text-[10px] text-muted-foreground mt-0.5 font-medium">— {quote.author}</p>
              </div>
              {quote.text_hi && (
                <div className="pt-2 border-t border-border/40">
                  <p className="text-xs italic text-foreground/80 leading-relaxed" lang="hi">"{quote.text_hi}"</p>
                  {quote.author_hi && (
                    <p className="text-[10px] text-muted-foreground mt-0.5 font-medium" lang="hi">— {quote.author_hi}</p>
                  )}
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
};

export default MotivationalQuote;
