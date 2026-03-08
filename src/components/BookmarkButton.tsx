import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Bookmark, BookmarkCheck } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

interface BookmarkButtonProps {
  examId: string;
  subject: string;
  topic: string;
  className?: string;
}

const BookmarkButton = ({ examId, subject, topic, className }: BookmarkButtonProps) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [bookmarked, setBookmarked] = useState(false);
  const [bookmarkId, setBookmarkId] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    supabase
      .from("bookmarked_topics")
      .select("id")
      .eq("user_id", user.id)
      .eq("exam_id", examId)
      .eq("topic", topic)
      .maybeSingle()
      .then(({ data }) => {
        if (data) {
          setBookmarked(true);
          setBookmarkId((data as any).id);
        }
      });
  }, [user, examId, topic]);

  const toggle = async () => {
    if (!user) return;
    if (bookmarked && bookmarkId) {
      await supabase.from("bookmarked_topics").delete().eq("id", bookmarkId);
      setBookmarked(false);
      setBookmarkId(null);
      toast({ title: "Bookmark removed" });
    } else {
      const { data } = await supabase
        .from("bookmarked_topics")
        .insert({ user_id: user.id, exam_id: examId, subject, topic } as any)
        .select("id")
        .single();
      if (data) {
        setBookmarked(true);
        setBookmarkId((data as any).id);
        toast({ title: "Topic bookmarked! 🔖", description: "Find it in your revision list" });
      }
    }
  };

  return (
    <button
      onClick={(e) => { e.stopPropagation(); toggle(); }}
      className={cn("p-1 rounded-md transition-colors hover:bg-muted", className)}
      title={bookmarked ? "Remove bookmark" : "Bookmark for revision"}
    >
      {bookmarked ? (
        <BookmarkCheck className="h-3.5 w-3.5 text-accent" />
      ) : (
        <Bookmark className="h-3.5 w-3.5 text-muted-foreground hover:text-accent" />
      )}
    </button>
  );
};

export default BookmarkButton;
