import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { motion } from "framer-motion";
import { CalendarIcon, Clock, Loader2, BookOpen, Target, Languages, Home, LogOut, Heart, Layers, ChevronDown, Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { format, differenceInDays } from "date-fns";
import { cn } from "@/lib/utils";
import { EXAM_SUB_OPTIONS, shouldShowSubOption, areSubOptionsComplete, buildSubOptionSuffix, type SubOption } from "@/config/examSubOptions";
import { SCHOOL_CLASSES, SCHOOL_BOARDS, SCHOOL_MEDIUMS } from "@/config/schoolMode";
import { studyDataService } from "@/services/studyDataService";

const EXAM_CATEGORIES: Record<string, string[]> = {
  "School Student": [
    "School Student (Class 6-12)",
  ],
  "Engineering & Science": [
    "JEE Main", "JEE Advanced", "BITSAT", "VITEEE", "WBJEE", "MHT CET", "KCET", "COMEDK",
    "GATE", "ESE (UPSC IES)", "ISRO Scientist", "DRDO Scientist (RAC)", "BARC OCES",
    "NEST", "IISER Aptitude Test", "CUET UG", "CUET PG",
  ],
  "Medical": ["NEET", "NEET PG", "AIIMS PG (INI-CET)", "FMGE", "GPAT", "NEET MDS", "NEET SS", "AIIMS Nursing Officer (NORCET)", "ESIC Nursing Officer"],
  "UPSC & Central Services": ["UPSC CSE", "UPSC CAPF", "UPSC NDA", "UPSC CDS", "UPSC EPFO", "UPSC CMS", "UPSC IFS (Forest Service)", "UPSC Geo-Scientist"],
  "State PSC": [
    "UPPSC PCS", "UPPSC RO/ARO", "UPPSC AE", "BPSC", "MPPSC", "RPSC RAS", "MPSC (Maharashtra)",
    "TNPSC Group 1", "TNPSC Group 2", "KPSC KAS", "WBPSC WBCS", "APPSC Group 1", "TSPSC Group 1",
    "HPSC HCS", "JKPSC", "JPSC", "OPSC OAS", "GPSC", "CGPSC", "UKPSC", "HPPSC",
  ],
  "SSC": ["SSC CGL", "SSC CHSL", "SSC MTS", "SSC GD Constable", "SSC CPO", "SSC Stenographer", "SSC JE", "SSC Selection Post", "SSC JHT", "SSC CAPF"],
  "UPSSSC & State Recruitment": [
    "UPSSSC PET", "UPSSSC Lekhpal", "UPSSSC Junior Assistant", "UPSSSC Forest Guard (Van Daroga)",
    "UPSSSC VDO", "UPSSSC Stenographer", "UPSSSC Mandi Parishad", "UPSSSC Gram Panchayat Adhikari",
    "UPSSSC Auditor / Assistant Accountant", "UPSSSC ANM", "UPSSSC X-Ray Technician",
    "Bihar SSC (BSSC) CGL", "Bihar SSC Inter Level", "RSMSSB CET (Rajasthan)", "Rajasthan Patwari",
    "Haryana CET (HSSC)", "MPESB Group 2 / Group 4", "WBSSC", "JSSC CGL", "CGVYAPAM",
  ],
  "Banking & Insurance": [
    "IBPS PO", "IBPS Clerk", "IBPS SO", "IBPS RRB PO", "IBPS RRB Clerk",
    "SBI PO", "SBI Clerk", "SBI SO", "RBI Grade B", "RBI Assistant",
    "LIC AAO", "LIC ADO", "LIC Assistant", "NIACL AO", "NIACL Assistant", "NABARD Grade A", "SIDBI Grade A", "IRDAI Assistant Manager",
  ],
  "Railways": ["RRB NTPC", "RRB Group D", "RRB ALP", "RRB JE", "RRB Technician", "RRB Paramedical", "RRB Ministerial & Isolated", "RPF Constable", "RPF SI"],
  "Teaching & UGC": [
    "UPTET", "CTET", "SUPER TET", "UP TGT/PGT", "KVS PGT/TGT", "NVS PGT/TGT", "DSSSB TGT/PGT",
    "REET (Rajasthan)", "HTET (Haryana)", "MPTET", "BTET (Bihar)", "TET (Tamil Nadu)",
    "UGC NET", "CSIR NET", "SET / SLET", "Bihar STET", "UP B.Ed JEE", "DElEd / BTC Entrance",
  ],
  "Police & Constabulary": [
    "UP Police Constable (UPP)", "UP SI", "UP Lekhpal", "UP VDO", "UP RO/ARO", "UP Junior Assistant",
    "UP Police Computer Operator", "Bihar Police SI", "Bihar Police Constable", "MP Police Constable", "MP Police SI",
    "Rajasthan Police Constable", "Rajasthan Police SI", "Delhi Police Constable", "Delhi Police Head Constable",
    "Haryana Police Constable", "Maharashtra Police Constable", "Punjab Police Constable", "WB Police Constable", "Jharkhand Police Constable",
  ],
  "Defence": [
    "NDA", "CDS", "AFCAT", "INET (Indian Navy)", "Indian Coast Guard Navik", "Agniveer Army (CEE)",
    "Agniveer Navy (SSR/MR)", "Agniveer Air Force", "Territorial Army", "BSF / CISF Head Constable",
  ],
  "Management, Law & Design": [
    "CAT", "XAT", "MAT", "CMAT", "SNAP", "NMAT", "IIFT", "TISSNET",
    "CLAT", "AILET", "LSAT India", "NID DAT", "NIFT Entrance", "UCEED", "CEED",
  ],
  "Commerce & Accounts": ["CA Foundation", "CA Intermediate", "CA Final", "CS Executive", "CS Professional", "CMA Foundation", "CMA Intermediate", "CMA Final"],
  "PSU & Other Government": [
    "DRDO MTS", "FCI Manager", "FCI Assistant Grade III", "EPFO Assistant", "ESIC UDC", "ESIC MTS",
    "Income Tax Inspector", "Intelligence Bureau (IB ACIO)", "CAPF Assistant Commandant", "DSSSB Group B/C",
    "NTPC Executive Trainee", "ONGC Non-Executive", "IOCL Apprentice", "AAI Junior Executive", "Coal India MT",
  ],
  "International & Language": ["GRE", "GMAT", "IELTS", "TOEFL", "SAT", "PTE", "DUOLINGO English Test"],
};

const EXAMS = Object.values(EXAM_CATEGORIES).flat();



// Exams that have paper/stage/tier variants the user must choose from
interface ExamVariantConfig {
  label: string; // e.g. "Select Paper" or "Select Stage"
  description: string;
  options: { value: string; label: string; description: string }[];
  multiSelect?: boolean; // true = user can pick multiple (e.g. Paper 1 + Paper 2)
}

const EXAM_VARIANTS: Record<string, ExamVariantConfig> = {
  "School Student (Class 6-12)": {
    label: "School Details",
    description: "Tell us about your class, board, and study medium",
    options: [], // We'll handle this differently with custom UI
    multiSelect: false,
  },
  "CTET": {
    label: "Select Paper",
    description: "CTET has two papers for different teaching levels",
    options: [
      { value: "Paper 1", label: "Paper 1 (Class 1-5)", description: "Primary stage — for teaching Class 1 to 5" },
      { value: "Paper 2", label: "Paper 2 (Class 6-8)", description: "Elementary stage — for teaching Class 6 to 8" },
    ],
    multiSelect: true,
  },
  "UPTET": {
    label: "Select Paper",
    description: "UPTET has two papers for different teaching levels",
    options: [
      { value: "Paper 1", label: "Paper 1 (Class 1-5)", description: "Primary level teacher" },
      { value: "Paper 2", label: "Paper 2 (Class 6-8)", description: "Upper primary level teacher" },
    ],
    multiSelect: true,
  },
  "UPSC CSE": {
    label: "Select Stage",
    description: "Which stage are you preparing for?",
    options: [
      { value: "Prelims", label: "Prelims (GS + CSAT)", description: "Preliminary examination — objective type" },
      { value: "Mains", label: "Mains", description: "Main examination — descriptive type" },
      { value: "Prelims + Mains", label: "Prelims + Mains (Full)", description: "Complete preparation for both stages" },
    ],
  },
  "UPPSC PCS": {
    label: "Select Stage",
    description: "Which stage are you preparing for?",
    options: [
      { value: "Prelims", label: "Prelims", description: "Preliminary examination" },
      { value: "Mains", label: "Mains", description: "Main examination" },
      { value: "Prelims + Mains", label: "Both (Full)", description: "Complete preparation" },
    ],
  },
  "SSC CGL": {
    label: "Select Tier",
    description: "SSC CGL has multiple tiers",
    options: [
      { value: "Tier 1", label: "Tier 1", description: "Preliminary — objective MCQ" },
      { value: "Tier 2", label: "Tier 2", description: "Mains — detailed papers" },
      { value: "Tier 1 + Tier 2", label: "Tier 1 + Tier 2 (Full)", description: "Complete preparation" },
    ],
  },
  "SSC CHSL": {
    label: "Select Tier",
    description: "SSC CHSL examination tiers",
    options: [
      { value: "Tier 1", label: "Tier 1", description: "Computer-based objective exam" },
      { value: "Tier 2", label: "Tier 2", description: "Descriptive paper" },
      { value: "Tier 1 + Tier 2", label: "Both (Full)", description: "Complete preparation" },
    ],
  },
  "SSC CPO": {
    label: "Select Paper",
    description: "SSC CPO examination papers",
    options: [
      { value: "Paper 1", label: "Paper 1", description: "Objective MCQ exam" },
      { value: "Paper 2", label: "Paper 2", description: "English language & comprehension" },
      { value: "Paper 1 + Paper 2", label: "Both (Full)", description: "Complete preparation" },
    ],
  },
  "NDA": {
    label: "Select Paper",
    description: "NDA written examination papers",
    options: [
      { value: "Mathematics", label: "Paper 1 — Mathematics", description: "Mathematics paper only" },
      { value: "GAT", label: "Paper 2 — GAT", description: "General Ability Test" },
      { value: "Both Papers", label: "Both Papers (Full)", description: "Complete preparation" },
    ],
  },
  "UGC NET": {
    label: "Select Paper",
    description: "UGC NET papers",
    options: [
      { value: "Paper 1", label: "Paper 1 (General)", description: "Teaching & research aptitude" },
      { value: "Paper 2", label: "Paper 2 (Subject)", description: "Subject-specific paper" },
      { value: "Paper 1 + Paper 2", label: "Both Papers (Full)", description: "Complete preparation" },
    ],
  },
  "GATE": {
    label: "Select Paper",
    description: "Choose your GATE subject paper",
    options: [
      { value: "CS", label: "Computer Science (CS)", description: "CSE / IT" },
      { value: "EC", label: "Electronics (ECE)", description: "Electronics & Communication" },
      { value: "ME", label: "Mechanical (ME)", description: "Mechanical Engineering" },
      { value: "EE", label: "Electrical (EE)", description: "Electrical Engineering" },
    ],
  },
  "IBPS PO": {
    label: "Select Stage",
    description: "IBPS PO examination stages",
    options: [
      { value: "Prelims", label: "Prelims", description: "Preliminary exam" },
      { value: "Mains", label: "Mains", description: "Main examination" },
      { value: "Prelims + Mains", label: "Both (Full)", description: "Complete preparation" },
    ],
  },
  "IBPS Clerk": {
    label: "Select Stage",
    description: "IBPS Clerk examination stages",
    options: [
      { value: "Prelims", label: "Prelims", description: "Preliminary exam" },
      { value: "Mains", label: "Mains", description: "Main examination" },
      { value: "Prelims + Mains", label: "Both (Full)", description: "Complete preparation" },
    ],
  },
  "SBI PO": {
    label: "Select Stage",
    description: "SBI PO examination stages",
    options: [
      { value: "Prelims", label: "Prelims", description: "Preliminary exam" },
      { value: "Mains", label: "Mains", description: "Main examination" },
      { value: "Prelims + Mains", label: "Both (Full)", description: "Complete preparation" },
    ],
  },
  "SBI Clerk": {
    label: "Select Stage",
    description: "SBI Clerk examination stages",
    options: [
      { value: "Prelims", label: "Prelims", description: "Preliminary exam" },
      { value: "Mains", label: "Mains", description: "Main examination" },
      { value: "Prelims + Mains", label: "Both (Full)", description: "Complete preparation" },
    ],
  },
  "RBI Grade B": {
    label: "Select Phase",
    description: "RBI Grade B examination phases",
    options: [
      { value: "Phase 1", label: "Phase 1", description: "Objective type exam" },
      { value: "Phase 2", label: "Phase 2", description: "Descriptive + objective" },
      { value: "Phase 1 + Phase 2", label: "Both (Full)", description: "Complete preparation" },
    ],
  },
  "RRB NTPC": {
    label: "Select Stage",
    description: "RRB NTPC examination stages",
    options: [
      { value: "CBT 1", label: "CBT 1 (Prelims)", description: "First stage screening" },
      { value: "CBT 2", label: "CBT 2 (Mains)", description: "Second stage exam" },
      { value: "CBT 1 + CBT 2", label: "Both (Full)", description: "Complete preparation" },
    ],
  },
  "KVS PGT/TGT": {
    label: "Select Category",
    description: "Choose your teaching category",
    options: [
      { value: "PGT", label: "PGT", description: "Post Graduate Teacher" },
      { value: "TGT", label: "TGT", description: "Trained Graduate Teacher" },
      { value: "PRT", label: "PRT", description: "Primary Teacher" },
    ],
  },
  "NVS PGT/TGT": {
    label: "Select Category",
    description: "Choose your teaching category",
    options: [
      { value: "PGT", label: "PGT", description: "Post Graduate Teacher" },
      { value: "TGT", label: "TGT", description: "Trained Graduate Teacher" },
    ],
  },
  "DSSSB TGT/PGT": {
    label: "Select Category",
    description: "Choose your teaching category",
    options: [
      { value: "PGT", label: "PGT", description: "Post Graduate Teacher" },
      { value: "TGT", label: "TGT", description: "Trained Graduate Teacher" },
    ],
  },
  "UP TGT/PGT": {
    label: "Select Category",
    description: "UPSESSB conducts TGT (Class 9-10) & PGT (Class 11-12) recruitment",
    options: [
      { value: "TGT", label: "TGT", description: "Trained Graduate Teacher — Class 9-10" },
      { value: "PGT", label: "PGT", description: "Post Graduate Teacher — Class 11-12" },
    ],
  },
  "BPSC": {
    label: "Select Stage",
    description: "BPSC examination stages",
    options: [
      { value: "Prelims", label: "Prelims", description: "Preliminary exam" },
      { value: "Mains", label: "Mains", description: "Main examination" },
      { value: "Prelims + Mains", label: "Both (Full)", description: "Complete preparation" },
    ],
  },
  "MPPSC": {
    label: "Select Stage",
    description: "MPPSC examination stages",
    options: [
      { value: "Prelims", label: "Prelims", description: "Preliminary exam" },
      { value: "Mains", label: "Mains", description: "Main examination" },
      { value: "Prelims + Mains", label: "Both (Full)", description: "Complete preparation" },
    ],
  },
  "RPSC RAS": {
    label: "Select Stage",
    description: "RPSC RAS examination stages",
    options: [
      { value: "Prelims", label: "Prelims", description: "Preliminary exam" },
      { value: "Mains", label: "Mains", description: "Main examination" },
      { value: "Prelims + Mains", label: "Both (Full)", description: "Complete preparation" },
    ],
  },
  "MPSC (Maharashtra)": {
    label: "Select Stage",
    description: "MPSC examination stages",
    options: [
      { value: "Prelims", label: "Prelims", description: "Preliminary exam" },
      { value: "Mains", label: "Mains", description: "Main examination" },
      { value: "Prelims + Mains", label: "Both (Full)", description: "Complete preparation" },
    ],
  },
  "TNPSC Group 1": {
    label: "Select Stage",
    description: "TNPSC Group 1 stages",
    options: [
      { value: "Prelims", label: "Prelims", description: "Preliminary exam" },
      { value: "Mains", label: "Mains", description: "Main examination" },
      { value: "Prelims + Mains", label: "Both (Full)", description: "Complete preparation" },
    ],
  },
  "WBPSC WBCS": {
    label: "Select Stage",
    description: "WBCS examination stages",
    options: [
      { value: "Prelims", label: "Prelims", description: "Preliminary exam" },
      { value: "Mains", label: "Mains", description: "Main examination" },
      { value: "Prelims + Mains", label: "Both (Full)", description: "Complete preparation" },
    ],
  },
  "CA Foundation": {
    label: "Select Paper Focus",
    description: "CA Foundation has 4 papers",
    options: [
      { value: "All 4 Papers", label: "All 4 Papers (Full)", description: "Accounting, BL, QA, BE & BCK" },
      { value: "Accounting + BL", label: "Accounting + Business Laws", description: "Paper 1 & 2 focus" },
      { value: "QA + BE/BCK", label: "QA + BE & BCK", description: "Paper 3 & 4 focus" },
    ],
  },
  "CA Intermediate": {
    label: "Select Group",
    description: "CA Intermediate has 2 groups",
    options: [
      { value: "Group 1", label: "Group 1", description: "Papers 1-3" },
      { value: "Group 2", label: "Group 2", description: "Papers 4-6" },
      { value: "Both Groups", label: "Both Groups (Full)", description: "Complete preparation" },
    ],
  },
  "CMA Intermediate": {
    label: "Select Group",
    description: "CMA Inter has 2 groups",
    options: [
      { value: "Group 1", label: "Group 1", description: "Papers 5-8" },
      { value: "Group 2", label: "Group 2", description: "Papers 9-12" },
      { value: "Both Groups", label: "Both Groups (Full)", description: "Complete preparation" },
    ],
  },
  "BITSAT": {
    label: "Select Session",
    description: "Choose your BITSAT attempt session",
    options: [
      { value: "Session 1", label: "Session 1 (May)", description: "First session" },
      { value: "Session 2", label: "Session 2 (June)", description: "Second session" },
      { value: "Both Sessions", label: "Both Sessions", description: "Two attempts" },
    ],
  },
  "NEET PG": {
    label: "Select Focus",
    description: "Preparation focus for NEET PG",
    options: [
      { value: "Full Syllabus", label: "Full Syllabus", description: "All 19 subjects" },
      { value: "Clinical Subjects", label: "Clinical Subjects", description: "Medicine, Surgery, OBG, Paeds etc." },
      { value: "Pre & Para Clinical", label: "Pre & Para Clinical", description: "Anatomy, Physio, Biochem, Pharma, Path etc." },
    ],
  },
  "CAT": {
    label: "Select Section Focus",
    description: "Which section needs most focus?",
    options: [
      { value: "Full (VARC + DILR + QA)", label: "Full Mock Prep", description: "All three sections" },
      { value: "VARC Focus", label: "VARC Focus", description: "Verbal Ability & RC" },
      { value: "DILR Focus", label: "DILR Focus", description: "Data Interpretation & LR" },
      { value: "QA Focus", label: "QA Focus", description: "Quantitative Ability" },
    ],
  },
  "CLAT": {
    label: "Select Level",
    description: "Undergraduate or Postgraduate",
    options: [
      { value: "CLAT UG", label: "CLAT UG", description: "5-year integrated law" },
      { value: "CLAT PG", label: "CLAT PG", description: "LLM admission" },
    ],
  },
  "REET (Rajasthan)": {
    label: "Select Level",
    description: "REET teaching levels",
    options: [
      { value: "Level 1", label: "Level 1 (Class 1-5)", description: "Primary teacher" },
      { value: "Level 2", label: "Level 2 (Class 6-8)", description: "Upper primary teacher" },
      { value: "Both Levels", label: "Both Levels (Full)", description: "Complete preparation" },
    ],
  },
  "HTET (Haryana)": {
    label: "Select Level",
    description: "HTET teaching levels",
    options: [
      { value: "Level 1 (PRT)", label: "Level 1 — PRT", description: "Class 1-5" },
      { value: "Level 2 (TGT)", label: "Level 2 — TGT", description: "Class 6-8" },
      { value: "Level 3 (PGT)", label: "Level 3 — PGT", description: "Class 9-12" },
    ],
  },
  "BTET (Bihar)": {
    label: "Select Paper",
    description: "BTET papers",
    options: [
      { value: "Paper 1", label: "Paper 1 (Class 1-5)", description: "Primary level" },
      { value: "Paper 2", label: "Paper 2 (Class 6-8)", description: "Upper primary level" },
      { value: "Both Papers", label: "Both Papers (Full)", description: "Complete preparation" },
    ],
  },
  "Agniveer Army (CEE)": {
    label: "Select Trade",
    description: "Choose your Agniveer trade",
    options: [
      { value: "GD (General Duty)", label: "Agniveer GD", description: "General Duty soldier" },
      { value: "Technical", label: "Agniveer Technical", description: "Technical trade" },
      { value: "Clerk / SKT", label: "Agniveer Clerk/SKT", description: "Clerk / Store Keeper Technical" },
      { value: "Tradesman", label: "Agniveer Tradesman", description: "Tradesman roles" },
    ],
  },
  "Agniveer Navy (SSR/MR)": {
    label: "Select Branch",
    description: "Choose Agniveer Navy branch",
    options: [
      { value: "SSR", label: "SSR (Senior Secondary Recruit)", description: "10+2 level" },
      { value: "MR", label: "MR (Matric Recruit)", description: "10th level" },
    ],
  },
  "Indian Coast Guard Navik": {
    label: "Select Branch",
    description: "Choose Navik branch",
    options: [
      { value: "GD", label: "Navik GD (General Duty)", description: "General Duty" },
      { value: "DB", label: "Navik DB (Domestic Branch)", description: "Domestic Branch" },
      { value: "Yantrik", label: "Yantrik", description: "Technical/Engineering" },
    ],
  },
  "IBPS RRB PO": {
    label: "Select Stage",
    description: "IBPS RRB Officer Scale 1 stages",
    options: [
      { value: "Prelims", label: "Prelims", description: "Preliminary exam" },
      { value: "Mains", label: "Mains", description: "Main examination" },
      { value: "Prelims + Mains", label: "Both (Full)", description: "Complete preparation" },
    ],
  },
  "IBPS RRB Clerk": {
    label: "Select Stage",
    description: "IBPS RRB Office Assistant stages",
    options: [
      { value: "Prelims", label: "Prelims", description: "Preliminary exam" },
      { value: "Mains", label: "Mains", description: "Main examination" },
      { value: "Prelims + Mains", label: "Both (Full)", description: "Complete preparation" },
    ],
  },
  "NABARD Grade A": {
    label: "Select Phase",
    description: "NABARD Grade A exam phases",
    options: [
      { value: "Phase 1", label: "Phase 1", description: "Preliminary" },
      { value: "Phase 2", label: "Phase 2", description: "Mains (descriptive)" },
      { value: "Phase 1 + Phase 2", label: "Both (Full)", description: "Complete preparation" },
    ],
  },
  "SBI SO": {
    label: "Select Post",
    description: "SBI Specialist Officer post",
    options: [
      { value: "IT Officer", label: "IT Officer", description: "Systems / IT roles" },
      { value: "Law Officer", label: "Law Officer", description: "Legal post" },
      { value: "Manager (Marketing)", label: "Manager (Marketing)", description: "Marketing & Sales" },
      { value: "Other Specialist", label: "Other Specialist", description: "Generic SO prep" },
    ],
  },
  "IBPS SO": {
    label: "Select Post",
    description: "IBPS Specialist Officer post",
    options: [
      { value: "IT Officer", label: "IT Officer (Scale 1)", description: "Systems / IT" },
      { value: "Agriculture Officer", label: "Agriculture Officer", description: "Agri Field Officer" },
      { value: "Law Officer", label: "Law Officer", description: "Legal post" },
      { value: "HR/Personnel Officer", label: "HR / Personnel Officer", description: "HR specialist" },
      { value: "Marketing Officer", label: "Marketing Officer", description: "Marketing post" },
    ],
  },
};

const ALL_DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

// Sub-option field renderer
const SubOptionField = ({ subOption, value, onChange }: {
  subOption: SubOption;
  value: string | string[] | undefined;
  onChange: (val: string | string[]) => void;
}) => {
  if (subOption.type === "dropdown") {
    return (
      <div className="space-y-1.5">
        <label className="text-xs font-semibold block">{subOption.label}</label>
        <Select value={(value as string) || ""} onValueChange={(v) => onChange(v)}>
          <SelectTrigger className="h-11 text-sm font-medium">
            <SelectValue placeholder={subOption.placeholder} />
          </SelectTrigger>
          <SelectContent className="max-h-60">
            {subOption.options.map((opt) => (
              <SelectItem key={opt} value={opt}>{opt}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    );
  }

  if (subOption.type === "toggle") {
    return (
      <div className="space-y-1.5">
        <label className="text-xs font-semibold block">{subOption.label}</label>
        {subOption.description && <p className="text-[10px] text-muted-foreground">{subOption.description}</p>}
        <div className="space-y-2">
          {subOption.options.map((opt) => {
            const isSelected = value === opt.value;
            return (
              <button
                key={opt.value}
                onClick={() => onChange(opt.value)}
                className={cn(
                  "w-full flex items-start gap-3 p-3 rounded-xl border-2 text-left transition-all",
                  isSelected
                    ? "border-primary bg-primary/10 ring-2 ring-primary/20"
                    : "border-border hover:border-primary/50"
                )}
              >
                <div className={cn(
                  "w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 mt-0.5",
                  isSelected ? "border-primary bg-primary" : "border-muted-foreground/30"
                )}>
                  {isSelected && <div className="w-2 h-2 rounded-full bg-primary-foreground" />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-foreground">{opt.label}</p>
                  {opt.description && <p className="text-xs text-muted-foreground mt-0.5">{opt.description}</p>}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  if (subOption.type === "checkboxes") {
    const selectedValues = (Array.isArray(value) ? value : []) as string[];
    const toggleCheckbox = (val: string) => {
      const updated = selectedValues.includes(val)
        ? selectedValues.filter(v => v !== val)
        : [...selectedValues, val];
      onChange(updated);
    };
    return (
      <div className="space-y-1.5">
        <label className="text-xs font-semibold block">{subOption.label}</label>
        {subOption.description && <p className="text-[10px] text-muted-foreground">{subOption.description}</p>}
        <div className="grid grid-cols-2 gap-1.5">
          {subOption.options.map((opt) => {
            const isChecked = selectedValues.includes(opt.value);
            return (
              <button
                key={opt.value}
                onClick={() => toggleCheckbox(opt.value)}
                className={cn(
                  "flex items-center gap-2 p-2.5 rounded-lg border-2 text-left text-xs transition-all font-medium",
                  isChecked
                    ? "border-primary bg-primary/10 font-bold"
                    : "border-border hover:border-primary/50"
                )}
              >
                <Checkbox checked={isChecked} className="pointer-events-none h-4 w-4" />
                <span className="truncate">{opt.label}</span>
              </button>
            );
          })}
        </div>
        {subOption.minSelect && (
          <p className="text-[10px] text-muted-foreground text-center">
            Select at least {subOption.minSelect} subject{subOption.minSelect > 1 ? "s" : ""} · {selectedValues.length} selected
          </p>
        )}
      </div>
    );
  }

  return null;
};

const ExamSetup = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [step, setStep] = useState(1);
  const [examName, setExamName] = useState("");
  const [examSearch, setExamSearch] = useState("");
  const [examCategory, setExamCategory] = useState("All");

  const filteredExams = useMemo(() => {
    const q = examSearch.trim().toLowerCase();
    return Object.entries(EXAM_CATEGORIES)
      .filter(([cat]) => examCategory === "All" || cat === examCategory)
      .map(([cat, list]) => [cat, q ? list.filter((e) => e.toLowerCase().includes(q)) : list] as [string, string[]])
      .filter(([, list]) => list.length > 0);
  }, [examSearch, examCategory]);

  const [examVariant, setExamVariant] = useState<string[]>([]);
  const [subOptionValues, setSubOptionValues] = useState<Record<string, string | string[]>>({});
  
  // School mode states
  const [schoolClass, setSchoolClass] = useState("");
  const [schoolBoard, setSchoolBoard] = useState("");
  const [schoolMedium, setSchoolMedium] = useState("");
  
  const [examDate, setExamDate] = useState<Date>();
  const [hoursPerDay, setHoursPerDay] = useState("4");
  const [daysPerWeek, setDaysPerWeek] = useState("6");
  const [medium, setMedium] = useState("english");
  const [restDays, setRestDays] = useState<string[]>(["Sunday"]);
  const [loading, setLoading] = useState(false);
  const [examCount, setExamCount] = useState(0);
  const [checkingLimit, setCheckingLimit] = useState(true);
  const [adviceConfirmed, setAdviceConfirmed] = useState(false);

  const hasVariants = examName && EXAM_VARIANTS[examName];
  const variantConfig = hasVariants ? EXAM_VARIANTS[examName] : null;
  const subOptionsConfig = examName ? EXAM_SUB_OPTIONS[examName] : undefined;
  const hasSubOptions = subOptionsConfig && subOptionsConfig.subOptions.length > 0;
  // Sub-options visible based on current variant
  const visibleSubOptions = subOptionsConfig?.subOptions.filter(so => shouldShowSubOption(so, examVariant)) || [];
  
  // Total steps: 1(exam) + 1.5(variant if applicable) + 2(medium) + 3(date) + 4(hours) + 5(rest days if <7)
  // We use dynamic step numbering
  const getStepCount = () => {
    let count = 4; // exam, medium, date, hours
    if (hasVariants) count++; // variant step
    if (hasSubOptions && visibleSubOptions.length > 0) count++; // sub-options step
    if (parseInt(daysPerWeek) < 7) count++; // rest day step
    return count;
  };

  const daysRemaining = examDate ? differenceInDays(examDate, new Date()) : 0;

  useEffect(() => { checkExamLimit(); }, [user]);

  // Reset variant when exam changes
  useEffect(() => { setExamVariant([]); setSubOptionValues({}); }, [examName]);

  // Sync rest days with daysPerWeek
  useEffect(() => {
    const studyDays = parseInt(daysPerWeek);
    const restCount = 7 - studyDays;
    if (restCount === 0) {
      setRestDays([]);
    } else if (restDays.length !== restCount) {
      const defaults = ["Sunday", "Saturday", "Friday", "Thursday", "Wednesday", "Tuesday", "Monday"];
      setRestDays(defaults.slice(0, restCount));
    }
  }, [daysPerWeek]);

  const checkExamLimit = async () => {
    if (!user) {
      setCheckingLimit(false);
      return;
    }
    try {
      const exams = await studyDataService.getExams(user.id);
      setExamCount(exams.length);
    } catch (e) {
      console.warn("checkExamLimit error:", e);
      setExamCount(0);
    } finally {
      setCheckingLimit(false);
    }
  };

  const toggleRestDay = (day: string) => {
    const restCount = 7 - parseInt(daysPerWeek);
    setRestDays((prev) => {
      if (prev.includes(day)) return prev.filter((d) => d !== day);
      if (prev.length >= restCount) return [...prev.slice(1), day];
      return [...prev, day];
    });
  };

  const toggleVariant = (value: string) => {
    if (variantConfig?.multiSelect) {
      setExamVariant((prev) =>
        prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value]
      );
    } else {
      setExamVariant([value]);
    }
  };

  // Build the effective exam name with variant info
  const getEffectiveExamName = () => {
    let name = examName;
    
    // School mode: append class, board, medium
    if (examName === "School Student (Class 6-12)") {
      return `School Student - Class ${schoolClass} (${schoolBoard}) - ${schoolMedium}`;
    }
    
    if (examVariant.length) name += ` - ${examVariant.join(" + ")}`;
    const subSuffix = buildSubOptionSuffix(subOptionsConfig, examVariant, subOptionValues);
    if (subSuffix) name += ` (${subSuffix})`;
    return name;
  };

  const handleCreate = async () => {
    if (!user || !examDate) return;
    if (examCount >= 3) {
      toast({ title: "Limit Reached ⚠️", description: "Max 3 exams allowed.", variant: "destructive" });
      return;
    }

    setLoading(true);
    try {
      const effectiveName = getEffectiveExamName();
      toast({ title: "Loading syllabus... 🧠", description: "AI is preparing the syllabus for " + effectiveName });

      // Create exam and daily study plan using resilient pipeline
      await studyDataService.createExamAndPlan({
        userId: user.id,
        examName: effectiveName,
        examDate: format(examDate, "yyyy-MM-dd"),
        hoursPerDay: parseInt(hoursPerDay) || 4,
        daysPerWeek: parseInt(daysPerWeek) || 6,
        medium,
        restDays: parseInt(daysPerWeek) < 7 ? restDays : [],
        variant: examVariant.length > 0 ? examVariant.join(" + ") : undefined,
        subOptions: subOptionValues,
      });

      // Save school mode settings to profile if applicable
      if (examName === "School Student (Class 6-12)") {
        await supabase
          .from("profiles")
          .update({
            school_mode_settings: {
              isSchoolStudent: true,
              class: schoolClass,
              board: schoolBoard,
              medium: schoolMedium,
            },
          })
          .eq("user_id", user.id);
      }

      toast({ title: "All set! 🎉", description: "Your study plan is ready!" });
      navigate("/dashboard");
    } catch (error: any) {
      console.error("handleCreate error:", error);
      toast({ title: "Error", description: error.message || "Failed to generate plan", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  if (checkingLimit) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (examCount >= 3) {
    return (
      <div className="min-h-screen bg-background p-4 flex items-center justify-center">
        <Card className="max-w-md w-full">
          <CardContent className="p-6 text-center">
            <div className="text-4xl mb-3">📚</div>
            <h2 className="text-xl font-display font-black mb-2">Exam Limit Reached</h2>
            <p className="text-sm text-muted-foreground mb-4">
              You're already preparing for 3 exams. Remove one to add a new one.
            </p>
            <Button onClick={() => navigate("/dashboard")} className="gradient-primary h-11 w-full font-bold">
              Go to Home
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (examCount > 0 && !adviceConfirmed) {
    return (
      <div className="min-h-screen bg-background p-4 flex items-center justify-center">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
          <Card className="max-w-md w-full border-0 shadow-lg">
            <CardContent className="p-8 text-center space-y-5">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
              >
                <Heart className="h-14 w-14 text-destructive mx-auto" fill="hsl(var(--destructive))" />
              </motion.div>

              <div>
                <h2 className="text-xl font-display font-black text-foreground mb-2">
                  A Gentle Reminder 💛
                </h2>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  You already have <span className="font-bold text-foreground">{examCount} exam{examCount > 1 ? "s" : ""}</span> in your plan.
                  Remember — <span className="font-semibold text-primary">one goal, fully focused, is easier to achieve</span> than
                  juggling many at once.
                </p>
              </div>

              <div className="bg-muted/50 rounded-xl p-4">
                <p className="text-xs text-muted-foreground italic leading-relaxed">
                  "The man who chases two rabbits catches neither."
                  <br />
                  <span className="text-[10px] not-italic">— Stay focused, stay winning 🏆</span>
                </p>
              </div>

              <div className="space-y-2.5 pt-2">
                <Button
                  onClick={() => navigate("/dashboard")}
                  className="gradient-primary h-12 w-full font-bold"
                >
                  🎯 Stay Focused on Current Exam
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setAdviceConfirmed(true)}
                  className="h-11 w-full text-muted-foreground hover:text-foreground"
                >
                  I still want to add a new exam
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    );
  }

  // Navigation logic with variant step
  const handleNext = () => {
    if (step === 1) {
      if (hasVariants) {
        setStep(15); // variant step
      } else if (hasSubOptions && visibleSubOptions.length > 0) {
        setStep(16); // sub-options without variants
      } else {
        setStep(2);
      }
    } else if (step === 15) {
      // School mode skips medium step (already selected)
      if (examName === "School Student (Class 6-12)") {
        setMedium(schoolMedium === "English" ? "english" : "hindi");
        setStep(3); // Skip to date
      } else if (hasSubOptions && visibleSubOptions.length > 0) {
        setStep(16); // sub-options after variant
      } else {
        setStep(2);
      }
    } else if (step === 16) {
      setStep(2); // after sub-options → medium
    } else if (step === 2) {
      setStep(3);
    } else if (step === 3) {
      setStep(4);
    } else if (step === 4) {
      if (parseInt(daysPerWeek) < 7) {
        setStep(5);
      } else {
        handleCreate();
      }
    } else if (step === 5) {
      handleCreate();
    }
  };

  const handleBack = () => {
    if (step === 2) {
      if (hasSubOptions && visibleSubOptions.length > 0) {
        setStep(16);
      } else if (hasVariants) {
        setStep(15);
      } else {
        setStep(1);
      }
    } else if (step === 16) {
      if (hasVariants) {
        setStep(15);
      } else {
        setStep(1);
      }
    } else if (step === 15) {
      setStep(1);
    } else if (step === 3) {
      setStep(2);
    } else if (step === 4) {
      setStep(3);
    } else if (step === 5) {
      setStep(4);
    }
  };

  // Compute visual progress
  const totalSteps = getStepCount();
  const currentStepIndex = (() => {
    const steps = [1];
    if (hasVariants) steps.push(15);
    if (hasSubOptions && visibleSubOptions.length > 0) steps.push(16);
    steps.push(2, 3, 4);
    if (parseInt(daysPerWeek) < 7) steps.push(5);
    return steps.indexOf(step) + 1;
  })();

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-lg mx-auto pt-4">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <div className="flex items-center justify-between mb-1">
            <h1 className="text-xl font-display font-extrabold tracking-tight text-foreground">Set Up Your Exam</h1>
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="icon" onClick={() => navigate("/dashboard")} className="text-muted-foreground hover:text-foreground">
                <Home className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="icon" onClick={async () => { await supabase.auth.signOut(); navigate("/auth"); }} className="text-muted-foreground hover:text-destructive">
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          </div>
          <p className="text-xs text-muted-foreground mb-5 tracking-wide font-medium">Personalized study plan · {examCount}/3 exams</p>

          {/* Progress */}
          <div className="flex gap-1.5 mb-6">
            {Array.from({ length: totalSteps }).map((_, s) => (
              <div key={s} className={cn("h-1.5 flex-1 rounded-full transition-all", s < currentStepIndex ? "gradient-primary" : "bg-muted")} />
            ))}
          </div>

          {/* Step 1: Choose Exam */}
          {step === 1 && (
            <motion.div key="s1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
              <Card className="border-0 shadow-md">
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-base font-bold">
                    <Target className="h-5 w-5 text-primary" /> Choose Your Exam
                  </CardTitle>
                  <CardDescription className="text-xs">Select the exam you're preparing for</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {/* Search */}
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      value={examSearch}
                      onChange={(e) => setExamSearch(e.target.value)}
                      placeholder="Search exam (e.g. UPSSSC PET, NEET)..."
                      className="h-11 pl-9 pr-9 text-sm font-medium"
                    />
                    {examSearch && (
                      <button
                        onClick={() => setExamSearch("")}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                        aria-label="Clear search"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  {/* Category filter chips */}
                  <div className="flex gap-1.5 overflow-x-auto pb-1 -mx-1 px-1 scrollbar-none">
                    {["All", ...Object.keys(EXAM_CATEGORIES)].map((cat) => (
                      <button
                        key={cat}
                        onClick={() => setExamCategory(cat)}
                        className={cn(
                          "shrink-0 px-3 py-1.5 rounded-full text-[11px] font-bold border transition-all press",
                          examCategory === cat
                            ? "gradient-primary text-primary-foreground border-transparent"
                            : "bg-muted/50 text-muted-foreground border-border hover:border-primary/50"
                        )}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>

                  {/* Results */}
                  <div className="max-h-72 overflow-y-auto rounded-xl border border-border divide-y divide-border">
                    {filteredExams.length === 0 && (
                      <p className="p-4 text-center text-xs text-muted-foreground">No exam found. Try another keyword.</p>
                    )}
                    {filteredExams.map(([cat, list]) => (
                      <div key={cat}>
                        <p className="sticky top-0 z-10 bg-muted/80 backdrop-blur px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
                          {cat}
                        </p>
                        {list.map((exam) => (
                          <button
                            key={exam}
                            onClick={() => setExamName(exam)}
                            className={cn(
                              "w-full text-left px-3 py-2.5 text-sm font-medium transition-colors",
                              examName === exam
                                ? "bg-primary/10 text-primary font-bold"
                                : "hover:bg-muted/60 text-foreground"
                            )}
                          >
                            {exam}
                          </button>
                        ))}
                      </div>
                    ))}
                  </div>

                  {examName && (
                    <p className="text-xs text-muted-foreground font-medium">
                      Selected: <span className="text-foreground font-bold">{examName}</span>
                    </p>
                  )}

                  <Button onClick={handleNext} disabled={!examName} className="w-full h-11 gradient-primary font-bold">
                    Next →
                  </Button>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* Step 1.5: Variant Selection (Paper/Tier/Stage) */}
          {step === 15 && variantConfig && (
            <motion.div key="s15" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
              <Card className="border-0 shadow-md">
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-base font-bold">
                    <Layers className="h-5 w-5 text-secondary" /> {variantConfig.label}
                  </CardTitle>
                  <CardDescription className="text-xs">{variantConfig.description}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {/* School Mode Custom UI */}
                  {examName === "School Student (Class 6-12)" ? (
                    <>
                      {/* Class Selection */}
                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold block">Class</label>
                        <Select value={schoolClass} onValueChange={setSchoolClass}>
                          <SelectTrigger className="h-11 text-sm font-medium">
                            <SelectValue placeholder="Select your class" />
                          </SelectTrigger>
                          <SelectContent>
                            {SCHOOL_CLASSES.map((cls) => (
                              <SelectItem key={cls.value} value={cls.value}>
                                {cls.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      {/* Board Selection */}
                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold block">Board</label>
                        <Select value={schoolBoard} onValueChange={setSchoolBoard}>
                          <SelectTrigger className="h-11 text-sm font-medium">
                            <SelectValue placeholder="Select your board" />
                          </SelectTrigger>
                          <SelectContent className="max-h-60">
                            {SCHOOL_BOARDS.map((board) => (
                              <SelectItem key={board.value} value={board.value}>
                                {board.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      {/* Medium Selection */}
                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold block">Medium</label>
                        <div className="grid grid-cols-3 gap-2">
                          {SCHOOL_MEDIUMS.map((med) => (
                            <button
                              key={med.value}
                              onClick={() => setSchoolMedium(med.value)}
                              className={cn(
                                "p-2.5 rounded-lg border-2 text-xs font-bold transition-all",
                                schoolMedium === med.value
                                  ? "border-primary bg-primary/10 ring-2 ring-primary/20"
                                  : "border-border hover:border-primary/50"
                              )}
                            >
                              {med.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="flex gap-2">
                        <Button variant="outline" onClick={handleBack} className="flex-1 h-11 font-bold">
                          ← Back
                        </Button>
                        <Button
                          onClick={handleNext}
                          disabled={!schoolClass || !schoolBoard || !schoolMedium}
                          className="flex-1 h-11 gradient-primary font-bold"
                        >
                          Next →
                        </Button>
                      </div>
                    </>
                  ) : (
                    /* Regular Exam Variants */
                    <>
                      <div className="space-y-2">
                        {variantConfig.options.map((opt) => {
                          const isSelected = examVariant.includes(opt.value);
                          return (
                            <button
                              key={opt.value}
                              onClick={() => toggleVariant(opt.value)}
                              className={cn(
                                "w-full flex items-start gap-3 p-3.5 rounded-xl border-2 text-left transition-all",
                                isSelected
                                  ? "border-primary bg-primary/10 ring-2 ring-primary/20"
                                  : "border-border hover:border-primary/50"
                              )}
                            >
                              <Checkbox checked={isSelected} className="pointer-events-none mt-0.5" />
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-bold text-foreground">{opt.label}</p>
                                <p className="text-xs text-muted-foreground mt-0.5 font-medium">{opt.description}</p>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                      {variantConfig.multiSelect && (
                        <p className="text-[10px] text-muted-foreground text-center font-medium">
                          You can select multiple options
                        </p>
                      )}
                      <div className="flex gap-2">
                        <Button variant="outline" onClick={handleBack} className="flex-1 h-11 font-bold">← Back</Button>
                        <Button onClick={handleNext} disabled={examVariant.length === 0} className="flex-1 h-11 gradient-primary font-bold">
                          Next →
                        </Button>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* Step 1.6: Sub-Options (conditional choices like language, subject group) */}
          {step === 16 && hasSubOptions && visibleSubOptions.length > 0 && (
            <motion.div key="s16" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
              <Card className="border-0 shadow-md">
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-base font-bold">
                    <Layers className="h-5 w-5 text-accent" /> Additional Details
                  </CardTitle>
                  <CardDescription className="text-xs">Configure exam-specific options</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {visibleSubOptions.map((so) => (
                    <SubOptionField
                      key={so.key}
                      subOption={so}
                      value={subOptionValues[so.key]}
                      onChange={(val) => setSubOptionValues(prev => ({ ...prev, [so.key]: val }))}
                    />
                  ))}
                  <div className="flex gap-2">
                    <Button variant="outline" onClick={handleBack} className="flex-1 h-11 font-bold">← Back</Button>
                    <Button
                      onClick={handleNext}
                      disabled={!areSubOptionsComplete(subOptionsConfig, examVariant, subOptionValues)}
                      className="flex-1 h-11 gradient-primary font-bold"
                    >
                      Next →
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* Step 2: Medium */}
          {step === 2 && (
            <motion.div key="s2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
              <Card className="border-0 shadow-md">
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-base font-bold">
                    <Languages className="h-5 w-5 text-secondary" /> Select Medium
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { value: "english", label: "English", emoji: "🇬🇧" },
                      { value: "hindi", label: "हिंदी", emoji: "🇮🇳" },
                    ].map((lang) => (
                      <button
                        key={lang.value}
                        onClick={() => setMedium(lang.value)}
                        className={cn(
                          "p-3 rounded-xl border-2 text-center transition-all",
                          medium === lang.value
                            ? "border-primary bg-primary/10 ring-2 ring-primary/20"
                            : "border-border hover:border-primary/50"
                        )}
                      >
                        <span className="text-2xl block mb-1">{lang.emoji}</span>
                        <span className="font-display font-bold text-sm">{lang.label}</span>
                      </button>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" onClick={handleBack} className="flex-1 h-11 font-bold">← Back</Button>
                    <Button onClick={handleNext} className="flex-1 h-11 gradient-primary font-bold">Next →</Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* Step 3: Date */}
          {step === 3 && (
            <motion.div key="s3" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
              <Card className="border-0 shadow-md">
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-base font-bold">
                    <CalendarIcon className="h-5 w-5 text-secondary" /> Exam Date / Expected Exam Date
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline" className={cn("w-full h-11 justify-start text-left text-sm font-medium", !examDate && "text-muted-foreground")}>
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {examDate ? format(examDate, "PPP") : "Pick your exam / expected exam date"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single" selected={examDate} onSelect={setExamDate}
                        disabled={(date) => date < new Date()} initialFocus className="p-3 pointer-events-auto"
                      />
                    </PopoverContent>
                  </Popover>
                  {examDate && daysRemaining > 0 && (
                    <motion.div initial={{ scale: 0.8 }} animate={{ scale: 1 }} className="p-3 rounded-xl gradient-cool text-primary-foreground text-center">
                      <p className="text-3xl font-display font-black">{daysRemaining}</p>
                      <p className="text-xs opacity-90 font-medium">days remaining</p>
                    </motion.div>
                  )}
                  <div className="flex gap-2">
                    <Button variant="outline" onClick={handleBack} className="flex-1 h-11 font-bold">← Back</Button>
                    <Button onClick={handleNext} disabled={!examDate || daysRemaining <= 0} className="flex-1 h-11 gradient-primary font-bold">Next →</Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* Step 4: Hours */}
          {step === 4 && (
            <motion.div key="s4" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
              <Card className="border-0 shadow-md">
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-base font-bold">
                    <Clock className="h-5 w-5 text-accent" /> Your Availability
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <label className="text-xs font-semibold mb-1.5 block">Hours per day</label>
                    <Select value={hoursPerDay} onValueChange={setHoursPerDay}>
                      <SelectTrigger className="h-11 text-sm font-medium"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {[1,2,3,4,5,6,7,8,10,12].map((h) => (
                          <SelectItem key={h} value={String(h)}>{h} hours</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <label className="text-xs font-semibold mb-1.5 block">Days per week</label>
                    <Select value={daysPerWeek} onValueChange={setDaysPerWeek}>
                      <SelectTrigger className="h-11 text-sm font-medium"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {[3,4,5,6,7].map((d) => (
                          <SelectItem key={d} value={String(d)}>{d} days</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="p-3 rounded-xl bg-muted text-center">
                    <p className="text-xs text-muted-foreground font-medium">Total study time</p>
                    <p className="text-xl font-display font-bold text-foreground">
                      {Math.round(daysRemaining * (parseInt(daysPerWeek) / 7) * parseInt(hoursPerDay))} hours
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" onClick={handleBack} className="flex-1 h-11 font-bold">← Back</Button>
                    <Button onClick={handleNext} disabled={loading} className="flex-1 h-11 gradient-primary font-bold">
                      {parseInt(daysPerWeek) < 7 ? "Next →" : (
                        loading ? <><Loader2 className="animate-spin mr-1 h-4 w-4" /> Loading...</> : <><BookOpen className="mr-1 h-4 w-4" /> Generate Plan 🚀</>
                      )}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* Step 5: Rest Days */}
          {step === 5 && (
            <motion.div key="s5" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
              <Card className="border-0 shadow-md">
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-base font-bold">
                    🛋️ Choose Your Rest Days
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Select {7 - parseInt(daysPerWeek)} day{7 - parseInt(daysPerWeek) > 1 ? "s" : ""} to rest each week
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid grid-cols-2 gap-2">
                    {ALL_DAYS.map((day) => {
                      const isSelected = restDays.includes(day);
                      return (
                        <button
                          key={day}
                          onClick={() => toggleRestDay(day)}
                          className={cn(
                            "flex items-center gap-2 p-3 rounded-xl border-2 text-left text-sm transition-all font-medium",
                            isSelected
                              ? "border-accent bg-accent/10 font-bold"
                              : "border-border hover:border-accent/50"
                          )}
                        >
                          <Checkbox checked={isSelected} className="pointer-events-none" />
                          {day}
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-[10px] text-muted-foreground text-center font-medium">
                    {restDays.length}/{7 - parseInt(daysPerWeek)} rest days selected
                  </p>
                  <div className="flex gap-2">
                    <Button variant="outline" onClick={handleBack} className="flex-1 h-11 font-bold">← Back</Button>
                    <Button
                      onClick={handleCreate}
                      disabled={loading || restDays.length !== (7 - parseInt(daysPerWeek))}
                      className="flex-1 h-11 gradient-primary font-bold"
                    >
                      {loading ? <><Loader2 className="animate-spin mr-1 h-4 w-4" /> Loading...</> : <><BookOpen className="mr-1 h-4 w-4" /> Generate Plan 🚀</>}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </motion.div>
      </div>
    </div>
  );
};

export default ExamSetup;
