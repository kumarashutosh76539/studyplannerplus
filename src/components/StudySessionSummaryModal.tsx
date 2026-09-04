import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { studyDataService, TopicConfidenceRating } from "@/services/studyDataService";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import {
  Star,
  Sparkles,
  Clock,
  BookOpen,
  Coffee,
  Plus,
  Trash2,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  Zap,
  HelpCircle,
  TrendingUp,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";

export interface StudySessionSummaryModalProps {
  isOpen: boolean;
  onClose: () => void;
  durationMinutes: number;
  sessionType?: string;
  examId?: string;
  examName?: string;
  initialTopics?: string[];
  availableTopics?: { topic: string; subject?: string }[];
  onStartBreak?: () => void;
  onStartQuiz?: (topic: string) => void;
}

interface TopicRatingState {
  topic: string;
  subject: string;
  rating: number; // 1-5
  level: "low" | "moderate" | "high" | "mastered";
  notes: string;
  bookmarked?: boolean;
}

const RATING_LEVELS: { [key: number]: { label: string; hiLabel: string; level: "low" | "moderate" | "high" | "mastered"; color: string; badgeClass: string } } = {
  1: {
    label: "Need Major Review",
    hiLabel: "दोहराने की सख्त जरूरत",
    level: "low",
    color: "text-rose-500",
    badgeClass: "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20",
  },
  2: {
    label: "Somewhat Shaky",
    hiLabel: "थोड़ा कमजोर",
    level: "low",
    color: "text-amber-500",
    badgeClass: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
  },
  3: {
    label: "Getting There / Fair",
    hiLabel: "ठीक-ठाक समझ",
    level: "moderate",
    color: "text-yellow-500",
    badgeClass: "bg-yellow-500/10 text-yellow-600 dark:text-yellow-400 border-yellow-500/20",
  },
  4: {
    label: "Good / Confident",
    hiLabel: "आत्मविश्वास है",
    level: "high",
    color: "text-emerald-500",
    badgeClass: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
  },
  5: {
    label: "Mastered / High Confidence",
    hiLabel: "पूरी तरह से तैयार",
    level: "mastered",
    color: "text-primary",
    badgeClass: "bg-primary/10 text-primary border-primary/20",
  },
};

export const StudySessionSummaryModal = ({
  isOpen,
  onClose,
  durationMinutes,
  sessionType = "pomodoro",
  examId,
  examName,
  initialTopics = [],
  availableTopics = [],
  onStartBreak,
  onStartQuiz,
}: StudySessionSummaryModalProps) => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const { toast } = useToast();

  const [topicStates, setTopicStates] = useState<TopicRatingState[]>([]);
  const [newTopicInput, setNewTopicInput] = useState("");
  const [showAddCustom, setShowAddCustom] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Initialize topics when modal opens
  useEffect(() => {
    if (!isOpen) return;

    // Filter out duplicates and empty strings
    const uniqueTopics = Array.from(new Set(initialTopics.filter(Boolean)));

    // Look up previous confidence ratings from studyDataService if available
    const existingRatings = user ? studyDataService.getAllTopicConfidences(user.id) : {};

    const initialStates: TopicRatingState[] = uniqueTopics.map((topic) => {
      const match = availableTopics.find((a) => a.topic === topic);
      const subject = match?.subject || "General";
      const previous = existingRatings[topic];

      return {
        topic,
        subject,
        rating: previous?.rating || 4, // Default to confident 4-star
        level: previous?.level || "high",
        notes: previous?.notes || "",
        bookmarked: false,
      };
    });

    setTopicStates(initialStates);
  }, [isOpen, initialTopics, availableTopics, user]);

  const handleSetRating = (index: number, rating: number) => {
    const config = RATING_LEVELS[rating] || RATING_LEVELS[3];
    setTopicStates((prev) =>
      prev.map((item, i) =>
        i === index
          ? {
              ...item,
              rating,
              level: config.level,
            }
          : item
      )
    );
  };

  const handleSetNotes = (index: number, notes: string) => {
    setTopicStates((prev) =>
      prev.map((item, i) => (i === index ? { ...item, notes } : item))
    );
  };

  const handleRemoveTopic = (index: number) => {
    setTopicStates((prev) => prev.filter((_, i) => i !== index));
  };

  const handleAddTopic = (topicName: string, subjectName = "General") => {
    const clean = topicName.trim();
    if (!clean) return;
    if (topicStates.some((t) => t.topic.toLowerCase() === clean.toLowerCase())) {
      toast({ title: t("Topic already added", "टॉपिक पहले से जुड़ा हुआ है") });
      return;
    }

    const previous = user ? studyDataService.getTopicConfidence(user.id, clean) : null;
    setTopicStates((prev) => [
      ...prev,
      {
        topic: clean,
        subject: subjectName,
        rating: previous?.rating || 4,
        level: previous?.level || "high",
        notes: previous?.notes || "",
        bookmarked: false,
      },
    ]);
    setNewTopicInput("");
    setShowAddCustom(false);
  };

  const handleToggleBookmark = async (index: number) => {
    if (!user || !examId) return;
    const target = topicStates[index];
    const nextState = !target.bookmarked;

    setTopicStates((prev) =>
      prev.map((item, i) => (i === index ? { ...item, bookmarked: nextState } : item))
    );

    try {
      if (nextState) {
        await supabase.from("bookmarked_topics").insert({
          user_id: user.id,
          exam_id: examId,
          topic: target.topic,
          subject: target.subject,
          notes: target.notes || null,
        } as any);
        toast({
          title: t("Bookmarked for revision 🔖", "रिवीजन के लिए बुकमार्क किया गया 🔖"),
          description: target.topic,
        });
      } else {
        await supabase
          .from("bookmarked_topics")
          .delete()
          .eq("user_id", user.id)
          .eq("exam_id", examId)
          .eq("topic", target.topic);
        toast({ title: t("Bookmark removed", "बुकमार्क हटाया गया") });
      }
    } catch (e) {
      console.warn("Bookmark error:", e);
    }
  };

  const handleSaveAndClose = async () => {
    if (!user) {
      onClose();
      return;
    }

    setIsSaving(true);
    try {
      // 1. Save confidence ratings to local storage & memory service
      if (topicStates.length > 0) {
        const ratingsToSave: TopicConfidenceRating[] = topicStates.map((t) => ({
          topic: t.topic,
          subject: t.subject,
          examId,
          rating: t.rating,
          level: t.level,
          notes: t.notes || undefined,
          updatedAt: new Date().toISOString(),
          durationMinutes,
        }));
        studyDataService.saveMultipleTopicConfidences(user.id, ratingsToSave);
      }

      toast({
        title: t("Session logged & confidence saved! 🌟", "सत्र दर्ज और आत्मविश्वास सहेजा गया! 🌟"),
        description: t(
          `Logged ${durationMinutes} minutes of focused study.`,
          `${durationMinutes} मिनट का अध्ययन रिकॉर्ड किया गया।`
        ),
      });

      onClose();
    } catch (e) {
      console.warn("Failed to save session summary to remote, saved locally:", e);
      toast({
        title: t("Saved locally", "स्थानीय रूप से सहेजा गया"),
        description: t("Your ratings were updated.", "आपकी रेटिंग अपडेट हो गई।"),
      });
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  // Topics from available list that aren't yet added
  const unaddedAvailable = availableTopics
    .filter((a) => !topicStates.some((t) => t.topic.toLowerCase() === a.topic.toLowerCase()))
    .slice(0, 6);

  const averageRating =
    topicStates.length > 0
      ? (topicStates.reduce((sum, t) => sum + t.rating, 0) / topicStates.length).toFixed(1)
      : null;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        className="w-[calc(100%-1.5rem)] max-w-xl max-h-[90vh] overflow-y-auto p-4 sm:p-6 rounded-2xl z-[10001]"
        id="study-session-summary-dialog"
      >
        <DialogHeader className="text-left space-y-1">
          <div className="flex items-center gap-2">
            <div className="h-9 w-9 rounded-full bg-amber-500/10 text-amber-500 flex items-center justify-center flex-shrink-0">
              <Sparkles className="h-5 w-5 animate-pulse" />
            </div>
            <div>
              <DialogTitle className="text-lg sm:text-xl font-display font-bold flex items-center gap-2">
                {t("Study Session Complete!", "अध्ययन सत्र समाप्त!")}
              </DialogTitle>
              <DialogDescription className="text-xs sm:text-sm text-muted-foreground">
                {t(
                  "Great focus! Review the topics you covered and rate your confidence.",
                  "शानदार एकाग्रता! आपने जो टॉपिक पढ़े हैं उनकी समीक्षा करें और अपनी समझ को रेट करें।"
                )}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* Overview Stats Bar */}
        <div className="grid grid-cols-3 gap-2 p-3 bg-muted/40 rounded-xl border border-border/50 text-center">
          <div className="space-y-0.5">
            <span className="text-[11px] text-muted-foreground flex items-center justify-center gap-1">
              <Clock className="h-3 w-3 text-primary" /> {t("Duration", "अवधि")}
            </span>
            <p className="font-display font-bold text-sm sm:text-base text-foreground">
              {durationMinutes} <span className="text-xs font-normal text-muted-foreground">mins</span>
            </p>
          </div>
          <div className="space-y-0.5">
            <span className="text-[11px] text-muted-foreground flex items-center justify-center gap-1">
              <BookOpen className="h-3 w-3 text-accent" /> {t("Exam", "परीक्षा")}
            </span>
            <p className="font-display font-bold text-xs sm:text-sm text-foreground truncate px-1">
              {examName || t("General", "सामान्य")}
            </p>
          </div>
          <div className="space-y-0.5">
            <span className="text-[11px] text-muted-foreground flex items-center justify-center gap-1">
              <TrendingUp className="h-3 w-3 text-emerald-500" /> {t("Avg. Confidence", "औसत आत्मविश्वास")}
            </span>
            <p className="font-display font-bold text-sm sm:text-base text-foreground">
              {averageRating ? `${averageRating} / 5` : "—"}
            </p>
          </div>
        </div>

        {/* Topics Covered & Confidence Rating */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-primary" />
              {t("Topics Covered", "पढ़े गए टॉपिक")} ({topicStates.length})
            </h4>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setShowAddCustom(!showAddCustom)}
              className="h-7 text-xs gap-1 text-primary hover:text-primary"
              id="btn-add-topic-summary"
            >
              <Plus className="h-3.5 w-3.5" />
              {t("Add Topic", "टॉपिक जोड़ें")}
            </Button>
          </div>

          {/* Quick-add unadded topics chips */}
          {unaddedAvailable.length > 0 && !showAddCustom && (
            <div className="flex flex-wrap items-center gap-1.5 p-2 bg-muted/20 rounded-lg border border-border/40">
              <span className="text-[11px] text-muted-foreground font-medium mr-1">
                {t("Quick add:", "जल्दी जोड़ें:")}
              </span>
              {unaddedAvailable.map((item) => (
                <button
                  key={item.topic}
                  type="button"
                  onClick={() => handleAddTopic(item.topic, item.subject)}
                  className="text-[11px] px-2 py-0.5 rounded-full bg-background border border-border hover:border-primary hover:text-primary transition-colors flex items-center gap-1 truncate max-w-[200px]"
                >
                  <Plus className="h-2.5 w-2.5" />
                  <span className="truncate">{item.topic}</span>
                </button>
              ))}
            </div>
          )}

          {/* Custom topic input form */}
          {showAddCustom && (
            <div className="flex items-center gap-2 p-2 bg-muted/30 rounded-xl border border-border">
              <Input
                value={newTopicInput}
                onChange={(e) => setNewTopicInput(e.target.value)}
                placeholder={t("Enter topic name...", "टॉपिक का नाम दर्ज करें...")}
                className="h-8 text-xs"
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddTopic(newTopicInput);
                  }
                }}
                autoFocus
              />
              <Button
                type="button"
                size="sm"
                className="h-8 px-3 text-xs"
                onClick={() => handleAddTopic(newTopicInput)}
              >
                {t("Add", "जोड़ें")}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-8 px-2 text-xs"
                onClick={() => setShowAddCustom(false)}
              >
                {t("Cancel", "रद्द करें")}
              </Button>
            </div>
          )}

          {/* Empty state if no topics */}
          {topicStates.length === 0 && (
            <div className="text-center py-6 border border-dashed rounded-xl border-border/80 space-y-2">
              <BookOpen className="h-8 w-8 text-muted-foreground mx-auto opacity-50" />
              <p className="text-sm font-medium text-foreground">
                {t("No specific topics attached", "कोई टॉपिक नहीं चुना गया")}
              </p>
              <p className="text-xs text-muted-foreground max-w-xs mx-auto">
                {t(
                  "Add the topics you worked on during this session to rate your confidence.",
                  "इस सत्र के दौरान पढ़े गए टॉपिक जोड़ें ताकि आप अपनी समझ को रेट कर सकें।"
                )}
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShowAddCustom(true)}
                className="h-8 text-xs gap-1"
              >
                <Plus className="h-3.5 w-3.5" />
                {t("Add a Topic", "टॉपिक जोड़ें")}
              </Button>
            </div>
          )}

          {/* Topic Cards with Star Rating & Reflection */}
          <div className="space-y-3 max-h-[42vh] overflow-y-auto pr-1">
            {topicStates.map((item, index) => {
              const ratingInfo = RATING_LEVELS[item.rating] || RATING_LEVELS[3];

              return (
                <div
                  key={`${item.topic}-${index}`}
                  className="p-3.5 rounded-xl border border-border/70 bg-card/60 hover:bg-card/90 transition-colors space-y-2.5 shadow-sm"
                >
                  {/* Topic Title & Actions */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <Badge variant="outline" className="text-[10px] px-1.5 py-0 font-normal">
                          {item.subject}
                        </Badge>
                        <Badge variant="outline" className={cn("text-[10px] px-1.5 py-0 font-medium", ratingInfo.badgeClass)}>
                          {t(ratingInfo.label, ratingInfo.hiLabel)}
                        </Badge>
                      </div>
                      <p className="text-sm font-semibold text-foreground break-words">{item.topic}</p>
                    </div>

                    <div className="flex items-center gap-1 flex-shrink-0">
                      {examId && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-muted-foreground hover:text-amber-500"
                          onClick={() => handleToggleBookmark(index)}
                          title={t("Bookmark topic for revision", "रिवीजन के लिए बुकमार्क करें")}
                        >
                          {item.bookmarked ? (
                            <BookmarkCheck className="h-4 w-4 text-amber-500" />
                          ) : (
                            <Bookmark className="h-4 w-4" />
                          )}
                        </Button>
                      )}
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-muted-foreground hover:text-destructive"
                        onClick={() => handleRemoveTopic(index)}
                        title={t("Remove topic", "हटाएं")}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>

                  {/* Confidence Rating Control (5 Stars + Quick Presets) */}
                  <div className="space-y-1.5 pt-1 border-t border-border/40">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-muted-foreground flex items-center gap-1">
                        <Zap className="h-3 w-3 text-amber-500" />
                        {t("Confidence Rating:", "आत्मविश्वास रेटिंग:")}
                      </span>
                      <span className={cn("text-xs font-bold", ratingInfo.color)}>
                        {item.rating} / 5 · {t(ratingInfo.label, ratingInfo.hiLabel)}
                      </span>
                    </div>

                    {/* Star row */}
                    <div className="flex items-center gap-1.5">
                      {[1, 2, 3, 4, 5].map((starVal) => {
                        const isFilled = starVal <= item.rating;
                        return (
                          <button
                            key={starVal}
                            type="button"
                            onClick={() => handleSetRating(index, starVal)}
                            className={cn(
                              "p-1 rounded-md transition-all hover:scale-110 active:scale-95 focus:outline-none focus:ring-1 focus:ring-primary",
                              isFilled
                                ? "text-amber-400 hover:text-amber-500"
                                : "text-muted-foreground/30 hover:text-muted-foreground/60"
                            )}
                            title={`Rate ${starVal} out of 5`}
                            id={`star-${index}-${starVal}`}
                          >
                            <Star
                              className={cn(
                                "h-5 w-5 sm:h-6 sm:w-6 transition-all",
                                isFilled ? "fill-amber-400" : "fill-transparent"
                              )}
                            />
                          </button>
                        );
                      })}
                    </div>

                    {/* Quick Preset Pills */}
                    <div className="grid grid-cols-4 gap-1 pt-1">
                      <button
                        type="button"
                        onClick={() => handleSetRating(index, 1)}
                        className={cn(
                          "text-[10px] py-1 px-1.5 rounded-md border text-center transition-all truncate",
                          item.rating <= 2
                            ? "bg-rose-500/15 border-rose-500/40 text-rose-600 dark:text-rose-400 font-semibold"
                            : "border-border/60 hover:bg-muted text-muted-foreground"
                        )}
                      >
                        {t("Needs Review", "कमजोर")}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSetRating(index, 3)}
                        className={cn(
                          "text-[10px] py-1 px-1.5 rounded-md border text-center transition-all truncate",
                          item.rating === 3
                            ? "bg-yellow-500/15 border-yellow-500/40 text-yellow-600 dark:text-yellow-400 font-semibold"
                            : "border-border/60 hover:bg-muted text-muted-foreground"
                        )}
                      >
                        {t("Moderate", "औसत")}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSetRating(index, 4)}
                        className={cn(
                          "text-[10px] py-1 px-1.5 rounded-md border text-center transition-all truncate",
                          item.rating === 4
                            ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-600 dark:text-emerald-400 font-semibold"
                            : "border-border/60 hover:bg-muted text-muted-foreground"
                        )}
                      >
                        {t("Confident", "मजबूत")}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSetRating(index, 5)}
                        className={cn(
                          "text-[10px] py-1 px-1.5 rounded-md border text-center transition-all truncate",
                          item.rating === 5
                            ? "bg-primary/15 border-primary/40 text-primary font-semibold"
                            : "border-border/60 hover:bg-muted text-muted-foreground"
                        )}
                      >
                        {t("Mastered", "तैयार")}
                      </button>
                    </div>

                    {/* Optional Quick Reflection Note */}
                    <div className="pt-1.5">
                      <Input
                        value={item.notes}
                        onChange={(e) => handleSetNotes(index, e.target.value)}
                        placeholder={t("Key formula or revision reminder (optional)...", "मुख्य सूत्र या रिवीजन नोट (वैकल्पिक)...")}
                        className="h-7 text-xs bg-background/50 placeholder:text-muted-foreground/60"
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Motivational summary advice */}
        {topicStates.some((t) => t.rating <= 2) && (
          <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-start gap-2 text-xs text-amber-700 dark:text-amber-400">
            <HelpCircle className="h-4 w-4 flex-shrink-0 mt-0.5 text-amber-500" />
            <div>
              <p className="font-semibold">{t("Revision Tip", "रिवीजन सलाह")}</p>
              <p className="text-[11px] opacity-90">
                {t(
                  "Topics marked with lower confidence will be prioritized in your upcoming revision tests and study schedule.",
                  "कम आत्मविश्वास वाले टॉपिक आपके आगामी रिवीजन टेस्ट और शेड्यूल में प्राथमिकता पर रखे जाएंगे।"
                )}
              </p>
            </div>
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex flex-col-reverse sm:flex-row items-center justify-between gap-2 pt-3 border-t border-border mt-1">
          <div className="flex items-center gap-2 w-full sm:w-auto">
            {onStartBreak && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  handleSaveAndClose();
                  onStartBreak();
                }}
                className="gap-1.5 text-xs w-full sm:w-auto"
                id="btn-start-break-summary"
              >
                <Coffee className="h-3.5 w-3.5 text-accent" />
                {t("Take Break", "ब्रेक लें")}
              </Button>
            )}
            {onStartQuiz && topicStates.length > 0 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  const firstTopic = topicStates[0].topic;
                  handleSaveAndClose();
                  onStartQuiz(firstTopic);
                }}
                className="gap-1.5 text-xs w-full sm:w-auto"
                id="btn-start-quiz-summary"
              >
                <Zap className="h-3.5 w-3.5 text-primary" />
                {t("Practice Quiz", "क्विज अभ्यास")}
              </Button>
            )}
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="text-xs"
              id="btn-skip-summary"
            >
              {t("Skip", "छोड़ें")}
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleSaveAndClose}
              disabled={isSaving}
              className="gradient-primary text-xs px-4 font-semibold w-full sm:w-auto"
              id="btn-save-summary"
            >
              {t("Save & Finish", "सहेजें और समाप्त करें")}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
