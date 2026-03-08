import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { motion } from "framer-motion";
import { Sparkles, Loader2 } from "lucide-react";

const FALLBACK_QUOTES = [
  { text: "Success is the sum of small efforts, repeated day in and day out.", author: "Robert Collier" },
  { text: "The secret of getting ahead is getting started.", author: "Mark Twain" },
  { text: "Hard work beats talent when talent doesn't work hard.", author: "Tim Notke" },
  { text: "मेहनत इतनी खामोशी से करो कि सफलता शोर मचा दे।", author: "Hindi Proverb" },
  { text: "कोशिश करने वालों की कभी हार नहीं होती।", author: "Harivansh Rai Bachchan" },
  { text: "Discipline is the bridge between goals and accomplishment.", author: "Jim Rohn" },
];

const MotivationalQuote = () => {
  const [quote, setQuote] = useState<{ text: string; author: string } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDailyQuote();
  }, []);

  const fetchDailyQuote = async () => {
    try {
      // Try to get today's AI-generated quote
      const today = new Date().toISOString().split("T")[0];
      const { data: existing } = await supabase
        .from("daily_quotes" as any)
        .select("text, author")
        .eq("quote_date", today)
        .maybeSingle();

      if (existing) {
        setQuote(existing as any);
        setLoading(false);
        return;
      }

      // Trigger generation via edge function
      const resp = await supabase.functions.invoke("generate-daily-quote");
      if (resp.data && !resp.error) {
        setQuote({ text: resp.data.text, author: resp.data.author });
      } else {
        // Fallback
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
            <div>
              <p className="text-xs italic text-foreground/80 leading-relaxed">"{quote.text}"</p>
              <p className="text-[10px] text-muted-foreground mt-1 font-medium">— {quote.author}</p>
              <p className="text-[9px] text-muted-foreground/60 mt-0.5">✨ AI-generated daily at midnight</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
};

export default MotivationalQuote;
