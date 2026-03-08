import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { motion } from "framer-motion";
import { Sparkles } from "lucide-react";

const QUOTES = [
  { text: "Success is the sum of small efforts, repeated day in and day out.", author: "Robert Collier" },
  { text: "The secret of getting ahead is getting started.", author: "Mark Twain" },
  { text: "It does not matter how slowly you go as long as you do not stop.", author: "Confucius" },
  { text: "Hard work beats talent when talent doesn't work hard.", author: "Tim Notke" },
  { text: "Don't watch the clock; do what it does. Keep going.", author: "Sam Levenson" },
  { text: "The only way to do great work is to love what you do.", author: "Steve Jobs" },
  { text: "Believe you can and you're halfway there.", author: "Theodore Roosevelt" },
  { text: "Discipline is the bridge between goals and accomplishment.", author: "Jim Rohn" },
  { text: "Every expert was once a beginner.", author: "Helen Hayes" },
  { text: "Your limitation — it's only your imagination.", author: "Unknown" },
  { text: "Push yourself, because no one else is going to do it for you.", author: "Unknown" },
  { text: "मेहनत इतनी खामोशी से करो कि सफलता शोर मचा दे।", author: "Hindi Proverb" },
  { text: "कोशिश करने वालों की कभी हार नहीं होती।", author: "Harivansh Rai Bachchan" },
  { text: "सपने वो नहीं जो सोते वक्त आते हैं, सपने वो हैं जो सोने नहीं देते।", author: "APJ Abdul Kalam" },
  { text: "Education is the most powerful weapon which you can use to change the world.", author: "Nelson Mandela" },
  { text: "Success usually comes to those who are too busy to be looking for it.", author: "Henry David Thoreau" },
];

const MotivationalQuote = () => {
  const [quote, setQuote] = useState(QUOTES[0]);

  useEffect(() => {
    // Pick a quote based on the day so it changes daily
    const dayIndex = Math.floor(Date.now() / (1000 * 60 * 60 * 24)) % QUOTES.length;
    setQuote(QUOTES[dayIndex]);
  }, []);

  return (
    <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.3 }}>
      <Card className="border-0 shadow-sm bg-gradient-to-br from-primary/5 to-accent/5">
        <CardContent className="p-4">
          <div className="flex items-start gap-2.5">
            <Sparkles className="h-4 w-4 text-accent mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-xs italic text-foreground/80 leading-relaxed">"{quote.text}"</p>
              <p className="text-[10px] text-muted-foreground mt-1 font-medium">— {quote.author}</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
};

export default MotivationalQuote;
