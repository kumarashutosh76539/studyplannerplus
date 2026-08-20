import { useEffect } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Copy, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useState } from "react";
import { toast } from "@/hooks/use-toast";
import Seo from "@/components/Seo";

const SHORT_DESC_EN =
  "AI-powered study planner for UPSC, SSC, JEE, NEET, CTET & banking exams with daily plans, quizzes & mocks.";

const SHORT_DESC_HI =
  "UPSC, SSC, JEE, NEET, CTET aur banking exams ke liye AI study planner — daily plan, quiz aur mock tests.";

const FULL_DESC_EN = `StudyPlanner+ is an AI-powered exam preparation companion built for Indian competitive exams.

KEY FEATURES
• Personalized study plans for UPSC, SSC, JEE, NEET, CTET, Super TET, banking and 20+ more exams
• Daily topic-wise schedule that adapts to your exam date and rest days
• AI-generated study material for every topic in English or Hindi
• Daily quizzes, full-length mock tests and instant performance analytics
• Bookmarks, flashcards and weak-topic tracking
• Doubt solver powered by AI — get instant answers
• Calendar heatmap to visualise your consistency
• Works offline — your cached study material is available anytime
• Beautiful, distraction-free interface designed for daily use

WHY STUDYPLANNER+
Crack your exam with a smart routine, not just hard work. StudyPlanner+ breaks your syllabus into bite-sized daily tasks, reschedules missed topics automatically, and gives you AI-curated material so you never waste a study session.

PREMIUM PLANS
Start with a 3-day free trial. Affordable monthly, quarterly and yearly plans starting at ₹49.

Built with love for Indian aspirants.`;

const FULL_DESC_HI = `StudyPlanner+ ek AI-powered exam preparation app hai jo khaas Indian competitive exams ke liye banaya gaya hai.

MUKHYA FEATURES
• UPSC, SSC, JEE, NEET, CTET, Super TET, banking aur 20+ exams ke liye personalized study plan
• Aapki exam date aur rest days ke hisaab se adaptive daily schedule
• Har topic ke liye English ya Hindi me AI-generated study material
• Daily quiz, full-length mock test aur instant performance analytics
• Bookmarks, flashcards aur weak-topic tracking
• AI-powered Doubt Solver — turant answer paayein
• Consistency dikhata calendar heatmap
• Offline bhi kaam karta hai — cached material kabhi bhi padh sakte hain
• Saaf-suthra, distraction-free interface

KYUN CHUNEIN
Sirf mehnat nahi, smart routine se exam crack karein. StudyPlanner+ aapke syllabus ko chote daily tasks me todh deta hai, missed topics ko apne aap reschedule karta hai, aur AI material deta hai taaki har study session productive ho.

PREMIUM
3 din ka free trial. Monthly, quarterly aur yearly plans ₹49 se shuru.

Indian aspirants ke liye dil se banaya gaya.`;

function CopyBox({ label, text }: { label: string; text: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast({ title: "Copied to clipboard" });
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast({ title: "Copy failed", variant: "destructive" });
    }
  };
  return (
    <Card className="border-0 shadow-md">
      <CardContent className="p-4 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display font-bold text-sm">{label}</h3>
          <Button size="sm" variant="outline" className="h-7 text-[11px] gap-1" onClick={copy}>
            {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
            {copied ? "Copied" : "Copy"}
          </Button>
        </div>
        <pre className="text-[11px] whitespace-pre-wrap bg-muted/50 rounded-lg p-3 leading-relaxed font-mono">
          {text}
        </pre>
      </CardContent>
    </Card>
  );
}

const PressKit = () => {
  useEffect(() => {
    document.title = "Press Kit & Play Store Assets — StudyPlanner+";
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <Seo title={"StudyPlanner+ Press Kit | Brand Assets & Media Resources"} description={"Logos, screenshots, brand colours and company facts for journalists and creators covering StudyPlanner+."} path={"/press"} />
      <header className="border-b border-border sticky top-0 bg-background/80 backdrop-blur z-10">
        <div className="max-w-3xl mx-auto px-4 h-14 flex items-center gap-3">
          <Link to="/" className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-4 w-4" /> Home
          </Link>
          <h1 className="font-display font-bold text-base ml-2">Press Kit</h1>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6 space-y-5">
        <Card className="border-0 shadow-md bg-primary/5">
          <CardContent className="p-4 space-y-1.5">
            <h2 className="font-display font-bold">StudyPlanner+ — Play Store Submission Assets</h2>
            <p className="text-xs text-muted-foreground">
              Copy-paste ready text for Google Play Console. App name, descriptions, and brand info — English &amp; Hindi.
            </p>
          </CardContent>
        </Card>

        <CopyBox label="App Name (max 30 chars)" text="StudyPlanner+: Exam Prep AI" />
        <CopyBox
          label="Short Description — English (max 80 chars)"
          text={SHORT_DESC_EN}
        />
        <CopyBox
          label="Short Description — Hindi (max 80 chars)"
          text={SHORT_DESC_HI}
        />
        <CopyBox label="Full Description — English (max 4000 chars)" text={FULL_DESC_EN} />
        <CopyBox label="Full Description — Hindi (max 4000 chars)" text={FULL_DESC_HI} />

        <CopyBox
          label="Brand & Contact"
          text={`App Name: StudyPlanner+
Developer: StudyPlanner+
Category: Education
Content Rating: Everyone
Website: https://studyplannerplus.lovable.app
Privacy Policy: https://studyplannerplus.lovable.app/privacy-policy
Support Email: (apna support email yahan daalein)`}
        />

        <Card className="border-0 shadow-md">
          <CardContent className="p-4 space-y-3">
            <h3 className="font-display font-bold text-sm">Required Graphic Assets</h3>
            <ul className="text-xs space-y-1.5 list-disc pl-4 text-muted-foreground">
              <li>App icon — <strong>512×512 PNG</strong> (already in <code>/pwa-512x512.png</code>)</li>
              <li>Feature graphic — <strong>1024×500 PNG</strong> (Play listing banner)</li>
              <li>Phone screenshots — minimum 2, recommended 4–8 at <strong>1080×1920</strong> or similar 9:16</li>
              <li>(Optional) Tablet screenshots — 7" and 10"</li>
            </ul>
            <p className="text-[11px] text-muted-foreground">
              Tip: Apne phone par app ke ye pages screenshot lein — Dashboard, Today's Plan, Mock Test, Doubt Solver, Calendar Heatmap.
            </p>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-md">
          <CardContent className="p-4 space-y-3">
            <h3 className="font-display font-bold text-sm">TWA Build Steps (PWABuilder)</h3>
            <ol className="text-xs space-y-2 list-decimal pl-4 text-muted-foreground">
              <li>
                <a
                  href="https://www.pwabuilder.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary underline"
                >
                  pwabuilder.com
                </a> kholein → URL daalein: <code>https://studyplannerplus.lovable.app</code>
              </li>
              <li>"Package for Stores" → <strong>Android</strong> → Package ID: <code>app.lovable.studyplannerplus</code></li>
              <li><strong>.aab</strong> file download karein (signed-by-Google option recommended)</li>
              <li>Play Console se SHA-256 fingerprint copy karein → <code>public/.well-known/assetlinks.json</code> me paste karke republish karein</li>
              <li>Play Console me .aab upload → store listing fill (yahan se copy karein) → Internal testing → Production</li>
            </ol>
          </CardContent>
        </Card>
      </main>
    </div>
  );
};

export default PressKit;
