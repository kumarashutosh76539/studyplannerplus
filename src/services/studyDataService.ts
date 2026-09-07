import { supabase } from "@/integrations/supabase/client";

export interface Exam {
  id: string;
  user_id: string;
  exam_name: string;
  exam_date: string;
  hours_per_day: number;
  days_per_week: number;
  medium: string;
  status: string;
  syllabus?: any;
  study_plan?: any;
  created_at?: string;
  updated_at?: string;
}

export interface DailyTask {
  id: string;
  exam_id: string;
  user_id: string;
  task_date: string;
  topic: string;
  subject: string | null;
  status: string;
  quiz_score: number | null;
  is_pending_redo?: boolean;
  failed_at?: string | null;
  completed_at?: string | null;
  created_at?: string;
}

export interface TopicConfidenceRating {
  topic: string;
  subject?: string;
  examId?: string;
  rating: number; // 1 to 5
  level: "low" | "moderate" | "high" | "mastered";
  notes?: string;
  updatedAt: string;
  durationMinutes?: number;
}

interface TopicItem {
  subject: string;
  topic: string;
}

// Local storage keys
const EXAMS_KEY = (userId: string) => `studyplanner_exams_${userId}`;
const TASKS_KEY = (userId: string) => `studyplanner_tasks_${userId}`;

function getStudyDates(startDate: string, endDate: string, restDays: string[]): { studyDates: string[]; restDateList: string[] } {
  const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const studyDates: string[] = [];
  const restDateList: string[] = [];
  
  const start = new Date(startDate);
  const end = new Date(endDate);

  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    const dayName = dayNames[d.getDay()];
    const dateStr = d.toISOString().split("T")[0];
    if (!restDays.includes(dayName)) {
      studyDates.push(dateStr);
    } else {
      restDateList.push(dateStr);
    }
  }

  return { studyDates, restDateList };
}

function extractTopics(syllabus: any): TopicItem[] {
  const topics: TopicItem[] = [];
  if (!syllabus?.subjects || !Array.isArray(syllabus.subjects)) return topics;

  for (const subject of syllabus.subjects) {
    const subName = subject.name || "General";
    for (const topic of subject.topics || []) {
      if (topic.subtopics && topic.subtopics.length > 3) {
        for (let i = 0; i < topic.subtopics.length; i += 3) {
          const chunk = topic.subtopics.slice(i, i + 3);
          topics.push({
            subject: subName,
            topic: `${topic.name}: ${chunk.join(", ")}`,
          });
        }
      } else {
        const subtopicStr = topic.subtopics?.length ? `: ${topic.subtopics.join(", ")}` : "";
        topics.push({
          subject: subName,
          topic: `${topic.name}${subtopicStr}`,
        });
      }
    }
  }
  return topics;
}

// Fallback high-quality syllabi for popular exams
export function getStandardSyllabus(examName: string, medium: string = "english") {
  const isHindi = medium.toLowerCase() === "hindi";
  const name = examName.toLowerCase();

  if (name.includes("upsc") || name.includes("civil services")) {
    return {
      subjects: [
        {
          name: isHindi ? "भारतीय राजव्यवस्था एवं शासन" : "Indian Polity & Governance",
          topics: [
            { name: isHindi ? "संविधान की प्रस्तावना एवं बुनियादी ढांचा" : "Preamble & Basic Structure", subtopics: [isHindi ? "प्रस्तावना" : "Preamble", isHindi ? "नागरिकता" : "Citizenship", isHindi ? "मौलिक अधिकार" : "Fundamental Rights", isHindi ? "नीति निर्देशक तत्व" : "DPSP"] },
            { name: isHindi ? "कार्यपालिका एवं विधायिका" : "Union Executive & Parliament", subtopics: [isHindi ? "राष्ट्रपति" : "President", isHindi ? "प्रधानमंत्री" : "Prime Minister", isHindi ? "लोकसभा" : "Lok Sabha", isHindi ? "राज्यसभा" : "Rajya Sabha"] },
            { name: isHindi ? "न्यायपालिका" : "Judiciary", subtopics: [isHindi ? "सर्वोच्च न्यायालय" : "Supreme Court", isHindi ? "उच्च न्यायालय" : "High Courts", isHindi ? "न्यायिक समीक्षा" : "Judicial Review"] },
          ]
        },
        {
          name: isHindi ? "भारतीय इतिहास एवं कला-संस्कृति" : "Indian History & Culture",
          topics: [
            { name: isHindi ? "प्राचीन भारत" : "Ancient History", subtopics: [isHindi ? "सिंधु घाटी सभ्यता" : "Indus Valley", isHindi ? "वैदिक काल" : "Vedic Period", isHindi ? "मौर्य साम्राज्य" : "Mauryan Empire", isHindi ? "गुप्त काल" : "Gupta Empire"] },
            { name: isHindi ? "मध्यकालीन भारत" : "Medieval History", subtopics: [isHindi ? "दिल्ली सल्तनत" : "Delhi Sultanate", isHindi ? "मुगल साम्राज्य" : "Mughal Era", isHindi ? "भक्ति एवं सूफी आंदोलन" : "Bhakti & Sufi Movements"] },
            { name: isHindi ? "आधुनिक भारत" : "Modern History", subtopics: [isHindi ? "1857 का विद्रोह" : "Revolt of 1857", isHindi ? "भारतीय राष्ट्रीय कांग्रेस" : "INC Formations", isHindi ? "गांधीवादी युग" : "Gandhian Phase", isHindi ? "स्वतंत्रता संघर्ष" : "Freedom Struggle"] },
          ]
        },
        {
          name: isHindi ? "भूगोल" : "Geography",
          topics: [
            { name: isHindi ? "भौतिक भूगोल" : "Physical Geography", subtopics: [isHindi ? "भू-आकृति विज्ञान" : "Geomorphology", isHindi ? "जलवायु विज्ञान" : "Climatology", isHindi ? "समुद्र विज्ञान" : "Oceanography"] },
            { name: isHindi ? "भारतीय भूगोल" : "Indian Geography", subtopics: [isHindi ? "नदी तंत्र" : "Drainage System", isHindi ? "मानसून" : "Monsoon", isHindi ? "मृदा एवं प्राकृतिक वनस्पति" : "Soils & Forests", isHindi ? "खनिज संसाधन" : "Minerals"] },
          ]
        },
        {
          name: isHindi ? "भारतीय अर्थव्यवस्था" : "Indian Economy",
          topics: [
            { name: isHindi ? "राष्ट्रीय आय एवं विकास" : "National Income & Growth", subtopics: [isHindi ? "जीडीपी गणना" : "GDP/GNP", isHindi ? "मुद्रास्फीति" : "Inflation", isHindi ? "बैंकिंग प्रणाली" : "Banking System", isHindi ? "मौद्रिक नीति" : "Monetary Policy"] },
            { name: isHindi ? "राजकोषीय नीति एवं बजट" : "Fiscal Policy & Budget", subtopics: [isHindi ? "केंद्रीय बजट" : "Union Budget", isHindi ? "कर सुधार" : "Tax Reforms & GST", isHindi ? "सार्वजनिक वित्त" : "Public Finance"] },
          ]
        },
        {
          name: isHindi ? "पर्यावरण एवं पारिस्थितिकी" : "Environment & Ecology",
          topics: [
            { name: isHindi ? "जैव विविधता एवं संरक्षण" : "Biodiversity & Conservation", subtopics: [isHindi ? "राष्ट्रीय उद्यान" : "National Parks", isHindi ? "वन्यजीव अभयारण्य" : "Wildlife Sanctuaries", isHindi ? "जलवायु परिवर्तन" : "Climate Change"] },
          ]
        }
      ]
    };
  }

  if (name.includes("ssc") || name.includes("cgl") || name.includes("chsl")) {
    return {
      subjects: [
        {
          name: isHindi ? "मात्रात्मक योग्यता (Quantitative Aptitude)" : "Quantitative Aptitude",
          topics: [
            { name: isHindi ? "अंकगणित भाग 1" : "Arithmetic Part 1", subtopics: [isHindi ? "प्रतिशत" : "Percentage", isHindi ? "लाभ और हानि" : "Profit & Loss", isHindi ? "छूट" : "Discount", isHindi ? "साधारण एवं चक्रवृद्धि ब्याज" : "Simple & Compound Interest"] },
            { name: isHindi ? "अंकगणित भाग 2" : "Arithmetic Part 2", subtopics: [isHindi ? "अनुपात और समानुपात" : "Ratio & Proportion", isHindi ? "समय और कार्य" : "Time & Work", isHindi ? "समय, गति और दूरी" : "Speed Time Distance", isHindi ? "औसत" : "Average"] },
            { name: isHindi ? "उन्नत गणित (Advanced Math)" : "Advanced Mathematics", subtopics: [isHindi ? "बीजगणित" : "Algebra Identities", isHindi ? "त्रिकोणमिति" : "Trigonometry & Heights", isHindi ? "ज्यामिति" : "Geometry Triangles & Circles", isHindi ? "क्षेत्रमिति" : "Mensuration 2D/3D"] },
          ]
        },
        {
          name: isHindi ? "तार्किक क्षमता (Reasoning)" : "General Intelligence & Reasoning",
          topics: [
            { name: isHindi ? "मौखिक तर्क (Verbal Reasoning)" : "Verbal Reasoning", subtopics: [isHindi ? "सादृश्यता" : "Analogy", isHindi ? "वर्गीकरण" : "Classification", isHindi ? "श्रृंखला परीक्षण" : "Number/Letter Series", isHindi ? "कोडिंग-डिकोडिंग" : "Coding-Decoding"] },
            { name: isHindi ? "विश्लेषणात्मक तर्क" : "Analytical Reasoning", subtopics: [isHindi ? "रक्त संबंध" : "Blood Relations", isHindi ? "दिशा ज्ञान" : "Direction Sense", isHindi ? "न्याय निगमन" : "Syllogism", isHindi ? "बैठक व्यवस्था" : "Seating Arrangement"] },
          ]
        },
        {
          name: isHindi ? "अंग्रेजी भाषा" : "English Comprehension",
          topics: [
            { name: "Grammar & Vocabulary", subtopics: ["Error Spotting", "Fill in the Blanks", "Synonyms & Antonyms", "Idioms & Phrases", "One Word Substitution"] },
            { name: "Reading & Writing", subtopics: ["Sentence Improvement", "Cloze Test", "Reading Comprehension", "Para Jumbles"] },
          ]
        },
        {
          name: isHindi ? "सामान्य जागरूकता" : "General Awareness",
          topics: [
            { name: isHindi ? "सामान्य विज्ञान" : "General Science", subtopics: [isHindi ? "भौतिक विज्ञान" : "Physics", isHindi ? "रसायन विज्ञान" : "Chemistry", isHindi ? "जीव विज्ञान" : "Biology"] },
            { name: isHindi ? "स्टैटिक जीके एवं समसामयिकी" : "Static GK & Current Affairs", subtopics: [isHindi ? "भारतीय इतिहास व भूगोल" : "History & Geography", isHindi ? "भारतीय संविधान" : "Polity", isHindi ? "महत्वपूर्ण नियुक्तियां व पुरस्कार" : "Current Events & Awards"] },
          ]
        }
      ]
    };
  }

  if (name.includes("bank") || name.includes("ibps") || name.includes("sbi") || name.includes("rbi")) {
    return {
      subjects: [
        {
          name: isHindi ? "संख्यात्मक अभियोग्यता (Quantitative Aptitude)" : "Quantitative Aptitude",
          topics: [
            { name: isHindi ? "डेटा व्याख्या (Data Interpretation)" : "Data Interpretation", subtopics: [isHindi ? "तालिका और बार ग्राफ" : "Table & Bar Chart", isHindi ? "पाई चार्ट" : "Pie Charts", isHindi ? "कैसलेट डीआई" : "Caselet DI", isHindi ? "मिसिंग डीआई" : "Missing DI"] },
            { name: isHindi ? "गति गणना व अंकगणित" : "Speed Math & Arithmetic", subtopics: [isHindi ? "सरलीकरण ও सन्निकटन" : "Simplification & Approximation", isHindi ? "संख्या श्रृंखला" : "Number Series (Missing & Wrong)", isHindi ? "द्विघात समीकरण" : "Quadratic Equations", isHindi ? "अंकगणित समस्याएं" : "Word Problems"] },
          ]
        },
        {
          name: isHindi ? "तर्कशक्ति (Reasoning Ability)" : "Reasoning Ability",
          topics: [
            { name: isHindi ? "पहेलियाँ और बैठक व्यवस्था" : "Puzzles & Seating Arrangement", subtopics: [isHindi ? "वृत्ताकार और रैखिक व्यवस्था" : "Circular & Linear Seating", isHindi ? "मंजिल आधारित पहेली" : "Floor & Flat Puzzles", isHindi ? "बॉक्स और तिथि पहेली" : "Box & Date/Month Puzzles"] },
            { name: isHindi ? "विविध तर्क" : "Miscellaneous Reasoning", subtopics: [isHindi ? "असमानता" : "Inequalities", isHindi ? "न्याय निगमन" : "Syllogism (Only a few)", isHindi ? "रक्त संबंध और दिशा" : "Blood Relations & Direction", isHindi ? "कोडिंग" : "Chinese Coding"] },
          ]
        },
        {
          name: isHindi ? "अंग्रेजी भाषा" : "English Language",
          topics: [
            { name: "Grammar & Comprehension", subtopics: ["Reading Comprehension", "Cloze Test", "Error Detection", "Sentence Rearrangement", "Fillers & Match the Column"] },
          ]
        },
        {
          name: isHindi ? "बैंकिंग व वित्तीय जागरूकता" : "Banking & Financial Awareness",
          topics: [
            { name: isHindi ? "बैंकिंग अवधारणाएं" : "Banking Concepts", subtopics: [isHindi ? "आरबीआई कार्यप्रणाली" : "RBI Functions & Monetary Policy", isHindi ? "मुद्रा बाजार व पूंजी बाजार" : "Money & Capital Market", isHindi ? "सरकारी योजनाएं" : "Financial Inclusion & Schemes", isHindi ? "हालिया आर्थिक घटनाएं" : "Current Financial Affairs"] },
          ]
        }
      ]
    };
  }

  if (name.includes("railway") || name.includes("rrb") || name.includes("ntpc") || name.includes("group d")) {
    return {
      subjects: [
        {
          name: isHindi ? "गणित" : "Mathematics",
          topics: [
            { name: isHindi ? "संख्या प्रणाली एवं अंकगणित" : "Number System & Arithmetic", subtopics: [isHindi ? "एलसीएम और एचसीएफ" : "LCM & HCF", isHindi ? "दशमलव और भिन्न" : "Decimals & Fractions", isHindi ? "प्रतिशत और लाभ-हानि" : "Percentage, Profit & Loss", isHindi ? "समय, काम और दूरी" : "Time, Work, Speed & Distance"] },
            { name: isHindi ? "क्षेत्रमिति एवं बीजगणित" : "Mensuration & Algebra", subtopics: [isHindi ? "क्षेत्रमिति" : "Mensuration", isHindi ? "बीजगणित और त्रिकोणमिति" : "Algebra & Trigonometry", isHindi ? "प्राथमिक सांख्यिकी" : "Elementary Statistics"] },
          ]
        },
        {
          name: isHindi ? "सामान्य बुद्धिमत्ता एवं तर्कशक्ति" : "General Intelligence & Reasoning",
          topics: [
            { name: isHindi ? "तर्कशक्ति भाग 1" : "Reasoning Part 1", subtopics: [isHindi ? "सादृश्य" : "Analogies", isHindi ? "संख्या व वर्णमाला श्रृंखला" : "Number & Alphabet Series", isHindi ? "कोडिंग डिकोडिंग" : "Coding and Decoding", isHindi ? "गणितीय संक्रियाएं" : "Mathematical Operations"] },
            { name: isHindi ? "तर्कशक्ति भाग 2" : "Reasoning Part 2", subtopics: [isHindi ? "वेन आरेख" : "Venn Diagrams", isHindi ? "कथन और निष्कर्ष" : "Statement and Conclusions", isHindi ? "दिशा और रक्त संबंध" : "Direction and Blood Relations"] },
          ]
        },
        {
          name: isHindi ? "सामान्य विज्ञान" : "General Science",
          topics: [
            { name: isHindi ? "भौतिक एवं रसायन विज्ञान" : "Physics & Chemistry (10th CBSE)", subtopics: [isHindi ? "गति, बल और कार्य" : "Motion, Force, Work & Energy", isHindi ? "विद्युत एवं प्रकाश" : "Electricity & Optics", isHindi ? "रासायनिक अभिक्रियाएं" : "Chemical Reactions & Elements"] },
            { name: isHindi ? "जीव विज्ञान" : "Life Sciences (Biology)", subtopics: [isHindi ? "मानव शरीर क्रिया विज्ञान" : "Human Physiology", isHindi ? "पादप विज्ञान" : "Plant Biology", isHindi ? "रोग एवं पोषण" : "Diseases & Nutrition"] },
          ]
        },
        {
          name: isHindi ? "सामान्य जागरूकता" : "General Awareness & Current Affairs",
          topics: [
            { name: isHindi ? "समसामयिक घटनाएं व खेल" : "Current Events & Sports", subtopics: [isHindi ? "राष्ट्रीय और अंतर्राष्ट्रीय महत्व" : "National & International Events", isHindi ? "भारतीय संस्कृति और इतिहास" : "Indian Culture & History", isHindi ? "भारतीय संविधान एवं राजनीति" : "Polity & Governance"] },
          ]
        }
      ]
    };
  }

  if (name.includes("neet") || name.includes("medical")) {
    return {
      subjects: [
        {
          name: isHindi ? "भौतिक विज्ञान (Physics)" : "Physics",
          topics: [
            { name: "Mechanics", subtopics: ["Units & Measurements", "Kinematics", "Laws of Motion", "Work, Energy & Power", "Gravitation"] },
            { name: "Electrodynamics", subtopics: ["Electrostatics", "Current Electricity", "Magnetism", "Electromagnetic Induction & AC"] },
            { name: "Thermodynamics & Optics", subtopics: ["Thermal Properties of Matter", "Thermodynamics", "Ray Optics & Wave Optics"] },
          ]
        },
        {
          name: isHindi ? "रसायन विज्ञान (Chemistry)" : "Chemistry",
          topics: [
            { name: "Physical Chemistry", subtopics: ["Some Basic Concepts", "Structure of Atom", "Chemical Thermodynamics", "Equilibrium", "Solutions & Electrochemistry"] },
            { name: "Inorganic Chemistry", subtopics: ["Periodic Table", "Chemical Bonding", "Coordination Compounds", "p-Block & d-Block Elements"] },
            { name: "Organic Chemistry", subtopics: ["GOC (General Organic Chemistry)", "Hydrocarbons", "Alcohols, Phenols & Ethers", "Aldehydes & Ketones", "Biomolecules"] },
          ]
        },
        {
          name: isHindi ? "जीव विज्ञान (Biology)" : "Biology",
          topics: [
            { name: "Botany", subtopics: ["Plant Diversity", "Cell Structure & Cell Cycle", "Plant Physiology & Photosynthesis", "Genetics & Plant Breeding"] },
            { name: "Zoology", subtopics: ["Animal Kingdom", "Human Physiology (Digestion, Respiration, Circulation)", "Human Reproduction & Health", "Evolution & Ecology"] },
          ]
        }
      ]
    };
  }

  if (name.includes("jee") || name.includes("engineering")) {
    return {
      subjects: [
        {
          name: "Mathematics",
          topics: [
            { name: "Algebra", subtopics: ["Quadratic Equations", "Complex Numbers", "Matrices & Determinants", "Permutations & Combinations", "Binomial Theorem"] },
            { name: "Calculus", subtopics: ["Limits, Continuity & Differentiability", "Applications of Derivatives", "Definite & Indefinite Integrals", "Differential Equations"] },
            { name: "Coordinate Geometry & Vectors", subtopics: ["Straight Lines & Circles", "Conic Sections (Parabola, Ellipse, Hyperbola)", "Vectors & 3D Geometry"] },
          ]
        },
        {
          name: "Physics",
          topics: [
            { name: "Mechanics", subtopics: ["Kinematics & Vectors", "Newton's Laws & Friction", "Rotational Motion", "Gravitation & SHM"] },
            { name: "Electromagnetism", subtopics: ["Electrostatics & Gauss's Law", "Capacitance & Current Electricity", "Magnetic Effects of Current", "EMI & Alternating Currents"] },
            { name: "Modern Physics & Optics", subtopics: ["Dual Nature of Matter & Radiation", "Atoms & Nuclei", "Ray Optics & Wave Optics"] },
          ]
        },
        {
          name: "Chemistry",
          topics: [
            { name: "Physical Chemistry", subtopics: ["Mole Concept", "Atomic Structure", "Chemical Kinetics", "Thermodynamics & Equilibrium"] },
            { name: "Inorganic Chemistry", subtopics: ["Periodic Properties", "Chemical Bonding", "Coordination Compounds"] },
            { name: "Organic Chemistry", subtopics: ["GOC & Reaction Mechanisms", "Hydrocarbons", "Alkyl Halides, Alcohols & Carbonyls", "Biomolecules"] },
          ]
        }
      ]
    };
  }

  // Default generic comprehensive syllabus for any exam
  return {
    subjects: [
      {
        name: isHindi ? "मूलभूत विषय (Core Subjects)" : "Core Subjects",
        topics: [
          { name: isHindi ? "भाग 1: संकल्पना एवं सिद्धांत" : "Section 1: Fundamental Concepts", subtopics: [isHindi ? "सिद्धांत और परिभाषाएं" : "Theory & Definitions", isHindi ? "महत्वपूर्ण नियम" : "Core Principles", isHindi ? "उदाहरण और अनुप्रयोग" : "Applications & Examples"] },
          { name: isHindi ? "भाग 2: उन्नत विषय" : "Section 2: Advanced Topics", subtopics: [isHindi ? "विस्तृत अध्ययन" : "Detailed Analysis", isHindi ? "केस स्टडीज" : "Case Studies", isHindi ? "समस्या निवारण" : "Problem Solving Techniques"] },
        ]
      },
      {
        name: isHindi ? "तार्किक एवं संख्यात्मक क्षमता" : "Aptitude & Reasoning",
        topics: [
          { name: isHindi ? "तार्किक तर्कशक्ति" : "Logical Reasoning", subtopics: [isHindi ? "विश्लेषणात्मक तर्क" : "Analytical Reasoning", isHindi ? "पैटर्न पहचान" : "Pattern Recognition", isHindi ? "समस्या समाधान" : "Problem Solving"] },
          { name: isHindi ? "संख्यात्मक योग्यता" : "Quantitative Aptitude", subtopics: [isHindi ? "बुनियादी अंकगणित" : "Basic Arithmetic", isHindi ? "डेटा व्याख्या" : "Data Interpretation", isHindi ? "समय व कार्य" : "Time & Work Applications"] },
        ]
      },
      {
        name: isHindi ? "सामान्य अध्ययन एवं समसामयिकी" : "General Knowledge & Current Affairs",
        topics: [
          { name: isHindi ? "स्टैटिक जीके" : "Static General Knowledge", subtopics: [isHindi ? "भारतीय इतिहास व भूगोल" : "History & Geography", isHindi ? "संविधान और शासन" : "Polity & Governance", isHindi ? "विज्ञान और पर्यावरण" : "Science & Environment"] },
          { name: isHindi ? "समसामयिकी" : "Current Affairs", subtopics: [isHindi ? "राष्ट्रीय और अंतर्राष्ट्रीय महत्व" : "National Affairs", isHindi ? "अर्थव्यवस्था और पुरस्कार" : "Economy & Awards", isHindi ? "खेल एवं महत्वपूर्ण दिवस" : "Sports & Important Dates"] },
        ]
      }
    ]
  };
}

export class StudyDataService {
  /**
   * Get exams for a user, checking Supabase first, with robust local storage fallback
   */
  async getExams(userId: string): Promise<Exam[]> {
    if (!userId) return [];

    let localExams: Exam[] = [];
    try {
      const stored = localStorage.getItem(EXAMS_KEY(userId));
      if (stored) localExams = JSON.parse(stored);
    } catch (e) {
      console.warn("Error reading local exams:", e);
    }

    try {
      const { data, error } = await supabase
        .from("exams")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });

      if (error) {
        if (localExams.length > 0) return localExams;
        throw error;
      }

      if (data && data.length > 0) {
        // Merge Supabase exams with local cache
        const examMap = new Map<string, Exam>();
        // Add local first
        localExams.forEach(e => examMap.set(e.id, e));
        // Overwrite with Supabase
        (data as Exam[]).forEach(e => examMap.set(e.id, e));
        const merged = Array.from(examMap.values()).sort(
          (a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime()
        );
        try {
          localStorage.setItem(EXAMS_KEY(userId), JSON.stringify(merged));
        } catch {}
        return merged;
      }
    } catch (err) {
      if (localExams.length > 0) {
        console.warn("Cloud exam lookup failed; using saved device data:", err);
        return localExams;
      }
      throw err;
    }

    return localExams;
  }

  /**
   * Save or update an exam
   */
  async saveExam(exam: Exam): Promise<Exam> {
    const userId = exam.user_id;
    // 1. Update local storage immediately
    try {
      const stored = localStorage.getItem(EXAMS_KEY(userId));
      const list: Exam[] = stored ? JSON.parse(stored) : [];
      const idx = list.findIndex(e => e.id === exam.id);
      if (idx >= 0) {
        list[idx] = { ...list[idx], ...exam, updated_at: new Date().toISOString() };
      } else {
        list.unshift(exam);
      }
      localStorage.setItem(EXAMS_KEY(userId), JSON.stringify(list));
    } catch (e) {
      console.warn("Local storage saveExam error:", e);
    }

    // 2. Try Supabase in background/best-effort
    try {
      await supabase.from("exams").upsert({
        id: exam.id,
        user_id: exam.user_id,
        exam_name: exam.exam_name,
        exam_date: exam.exam_date,
        hours_per_day: exam.hours_per_day,
        days_per_week: exam.days_per_week,
        medium: exam.medium,
        status: exam.status,
        syllabus: exam.syllabus,
        study_plan: exam.study_plan,
      });
    } catch (err) {
      console.warn("Supabase upsert exam failed (local copy safe):", err);
    }

    return exam;
  }

  /**
   * Delete an exam and its associated tasks
   */
  async deleteExam(userId: string, examId: string): Promise<void> {
    // 1. Remove from local storage
    try {
      const storedExams = localStorage.getItem(EXAMS_KEY(userId));
      if (storedExams) {
        const list: Exam[] = JSON.parse(storedExams);
        localStorage.setItem(EXAMS_KEY(userId), JSON.stringify(list.filter(e => e.id !== examId)));
      }
      const storedTasks = localStorage.getItem(TASKS_KEY(userId));
      if (storedTasks) {
        const list: DailyTask[] = JSON.parse(storedTasks);
        localStorage.setItem(TASKS_KEY(userId), JSON.stringify(list.filter(t => t.exam_id !== examId)));
      }
    } catch (e) {
      console.warn("Local storage deleteExam error:", e);
    }

    // 2. Best-effort Supabase cleanup
    try {
      await supabase.from("daily_tasks").delete().eq("exam_id", examId);
      await supabase.from("exams").delete().eq("id", examId);
    } catch (e) {
      console.warn("Supabase deleteExam error:", e);
    }
  }

  /**
   * Get daily tasks for an exam
   */
  async getTasks(userId: string, examId: string): Promise<DailyTask[]> {
    let localTasks: DailyTask[] = [];
    try {
      const stored = localStorage.getItem(TASKS_KEY(userId));
      if (stored) {
        const all: DailyTask[] = JSON.parse(stored);
        localTasks = all.filter(t => t.exam_id === examId);
      }
    } catch (e) {
      console.warn("Local storage getTasks error:", e);
    }

    try {
      const { data, error } = await supabase
        .from("daily_tasks")
        .select("*")
        .eq("exam_id", examId)
        .order("task_date", { ascending: true });

      if (!error && data && data.length > 0) {
        // Merge Supabase tasks
        const taskMap = new Map<string, DailyTask>();
        localTasks.forEach(t => taskMap.set(t.id, t));
        (data as DailyTask[]).forEach(t => taskMap.set(t.id, t));
        const merged = Array.from(taskMap.values()).sort((a, b) => a.task_date.localeCompare(b.task_date));

        // Update all tasks in local storage
        try {
          const stored = localStorage.getItem(TASKS_KEY(userId));
          const all: DailyTask[] = stored ? JSON.parse(stored) : [];
          const otherTasks = all.filter(t => t.exam_id !== examId);
          localStorage.setItem(TASKS_KEY(userId), JSON.stringify([...otherTasks, ...merged]));
        } catch {}

        return merged;
      }
    } catch (err) {
      console.warn("Supabase getTasks error (using local cache):", err);
    }

    return localTasks;
  }

  /**
   * Get all tasks across all exams for a user (used by Today's Progress, calendar, etc.)
   */
  async getAllUserTasks(userId: string): Promise<DailyTask[]> {
    let localTasks: DailyTask[] = [];
    try {
      const stored = localStorage.getItem(TASKS_KEY(userId));
      if (stored) localTasks = JSON.parse(stored);
    } catch (e) {
      console.warn("Local storage getAllUserTasks error:", e);
    }

    try {
      const { data, error } = await supabase
        .from("daily_tasks")
        .select("*")
        .eq("user_id", userId)
        .order("task_date", { ascending: true });

      if (!error && data && data.length > 0) {
        const taskMap = new Map<string, DailyTask>();
        localTasks.forEach(t => taskMap.set(t.id, t));
        (data as DailyTask[]).forEach(t => taskMap.set(t.id, t));
        const merged = Array.from(taskMap.values()).sort((a, b) => a.task_date.localeCompare(b.task_date));
        try {
          localStorage.setItem(TASKS_KEY(userId), JSON.stringify(merged));
        } catch {}
        return merged;
      }
    } catch (err) {
      console.warn("Supabase getAllUserTasks error (using local cache):", err);
    }

    return localTasks;
  }

  /**
   * Save a batch of daily tasks
   */
  async saveTasks(userId: string, newTasks: DailyTask[]): Promise<void> {
    if (!newTasks.length) return;

    // 1. Local storage
    try {
      const stored = localStorage.getItem(TASKS_KEY(userId));
      const existing: DailyTask[] = stored ? JSON.parse(stored) : [];
      const taskMap = new Map<string, DailyTask>();
      existing.forEach(t => taskMap.set(t.id, t));
      newTasks.forEach(t => taskMap.set(t.id, t));
      const all = Array.from(taskMap.values()).sort((a, b) => a.task_date.localeCompare(b.task_date));
      localStorage.setItem(TASKS_KEY(userId), JSON.stringify(all));
    } catch (e) {
      console.warn("Local storage saveTasks error:", e);
    }

    // 2. Best-effort Supabase insert in batches
    try {
      for (let i = 0; i < newTasks.length; i += 50) {
        const batch = newTasks.slice(i, i + 50);
        await supabase.from("daily_tasks").upsert(batch);
      }
    } catch (e) {
      console.warn("Supabase upsert tasks failed (local tasks safe):", e);
    }
  }

  /**
   * Update task status (e.g., completed, failed, rescheduled)
   */
  async updateTask(userId: string, taskId: string, updates: Partial<DailyTask>): Promise<void> {
    // 1. Local storage
    try {
      const stored = localStorage.getItem(TASKS_KEY(userId));
      if (stored) {
        const list: DailyTask[] = JSON.parse(stored);
        const updated = list.map(t => t.id === taskId ? { ...t, ...updates } : t);
        localStorage.setItem(TASKS_KEY(userId), JSON.stringify(updated));
      }
    } catch (e) {
      console.warn("Local storage updateTask error:", e);
    }

    // 2. Best effort Supabase
    try {
      await supabase.from("daily_tasks").update(updates).eq("id", taskId);
    } catch (e) {
      console.warn("Supabase update daily_tasks error:", e);
    }
  }

  /**
   * Fetch or generate syllabus
   */
  async fetchSyllabus(examName: string, medium: string, variant?: string, subOptions?: any): Promise<any> {
    // Try Edge function with 15s timeout
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 15000);

      const res = await supabase.functions.invoke("generate-syllabus", {
        body: {
          examName,
          medium,
          variant,
          baseExamName: examName,
          subOptions,
        },
      });
      clearTimeout(timeoutId);

      if (res.data?.syllabus && res.data.syllabus.subjects?.length > 0) {
        return res.data.syllabus;
      }
    } catch (e) {
      console.warn("Edge function generate-syllabus timed out or failed, using curated syllabus:", e);
    }

    // High quality standard syllabus fallback
    return getStandardSyllabus(examName, medium);
  }

  /**
   * Full client-side plan generator algorithm (mirrors edge function faithfully)
   */
  generatePlanTasks(params: {
    examId: string;
    userId: string;
    syllabus: any;
    examDate: string;
    daysPerWeek: number;
    restDays: string[];
    medium: string;
  }): DailyTask[] {
    const { examId, userId, syllabus, examDate, daysPerWeek, restDays } = params;
    const today = new Date().toISOString().split("T")[0];
    const { studyDates, restDateList } = getStudyDates(today, examDate, restDays);

    if (studyDates.length === 0) {
      // If exam date is today or tomorrow, provide at least one day
      studyDates.push(today);
    }

    const allTopics = extractTopics(syllabus);
    if (allTopics.length === 0) {
      allTopics.push({ subject: "General", topic: "Comprehensive Topic Review" });
    }

    // Reserve last 10% of study days (min 2, max 7) for revision
    const revisionDaysCount = Math.min(7, Math.max(1, Math.floor(studyDates.length * 0.1)));
    const studyDaysCount = Math.max(1, studyDates.length - revisionDaysCount);
    const topicDates = studyDates.slice(0, studyDaysCount);
    const revisionDates = studyDates.slice(studyDaysCount);

    // Identify weekly revision days
    const totalWeeks = Math.ceil(topicDates.length / Math.max(1, daysPerWeek));
    const weeklyRevisionDates = new Set<string>();
    if (topicDates.length > 7) {
      for (let week = 0; week < totalWeeks; week++) {
        const weekStart = week * daysPerWeek;
        const weekEnd = Math.min(weekStart + daysPerWeek, topicDates.length);
        if (weekEnd - weekStart >= 3) {
          weeklyRevisionDates.add(topicDates[weekEnd - 1]);
        }
      }
    }

    const availableTopicDates = topicDates.filter(d => !weeklyRevisionDates.has(d));
    const finalTopicDates = availableTopicDates.length > 0 ? availableTopicDates : topicDates;

    const tasks: { date: string; topic: string; subject: string }[] = [];

    // Distribute topics across available days
    if (allTopics.length <= finalTopicDates.length) {
      const gap = finalTopicDates.length / allTopics.length;
      for (let i = 0; i < allTopics.length; i++) {
        const dateIndex = Math.floor(i * gap);
        tasks.push({
          date: finalTopicDates[dateIndex],
          topic: allTopics[i].topic,
          subject: allTopics[i].subject,
        });
      }
      // Fill remaining dates with practice
      const usedDates = new Set(tasks.map(t => t.date));
      const subjects = [...new Set(allTopics.map(t => t.subject))];
      let subIdx = 0;
      for (const date of finalTopicDates) {
        if (!usedDates.has(date)) {
          tasks.push({
            date,
            topic: `Practice & Mock Questions: ${subjects[subIdx % subjects.length]}`,
            subject: subjects[subIdx % subjects.length],
          });
          subIdx++;
        }
      }
    } else {
      const topicsPerDay = Math.ceil(allTopics.length / finalTopicDates.length);
      for (let i = 0; i < allTopics.length; i++) {
        const dateIndex = Math.min(Math.floor(i / topicsPerDay), finalTopicDates.length - 1);
        tasks.push({
          date: finalTopicDates[dateIndex],
          topic: allTopics[i].topic,
          subject: allTopics[i].subject,
        });
      }
    }

    // Weekly revision days
    const subjects = [...new Set(allTopics.map(t => t.subject))];
    let revSubIdx = 0;
    for (const date of weeklyRevisionDates) {
      tasks.push({
        date,
        topic: `Weekly Revision: ${subjects[revSubIdx % subjects.length]}`,
        subject: subjects[revSubIdx % subjects.length],
      });
      revSubIdx++;
    }

    // Final revision days
    for (let i = 0; i < revisionDates.length; i++) {
      if (i === revisionDates.length - 1) {
        tasks.push({
          date: revisionDates[i],
          topic: "Final Revision & Full Mock Test",
          subject: "All Subjects",
        });
      } else {
        tasks.push({
          date: revisionDates[i],
          topic: `Comprehensive Revision: ${subjects[i % subjects.length]}`,
          subject: subjects[i % subjects.length],
        });
      }
    }

    // Exam day entry
    tasks.push({
      date: examDate,
      topic: "Exam Day",
      subject: "All the best! 🎓",
    });

    // Rest days entries (so the user sees on their schedule: Rest Day)
    for (const date of restDateList) {
      tasks.push({
        date,
        topic: "Rest Day - Relax & Recharge",
        subject: "Rest Day",
      });
    }

    // Sort chronologically
    tasks.sort((a, b) => a.date.localeCompare(b.date));

    // Convert to DailyTask objects
    return tasks.map((t, idx) => ({
      id: crypto.randomUUID ? crypto.randomUUID() : `task_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 7)}`,
      exam_id: examId,
      user_id: userId,
      task_date: t.date,
      topic: t.topic,
      subject: t.subject,
      status: "pending",
      quiz_score: null,
      created_at: new Date().toISOString(),
    }));
  }

  /**
   * Complete resilient plan generation flow
   */
  async createExamAndPlan(params: {
    userId: string;
    examName: string;
    examDate: string;
    hoursPerDay: number;
    daysPerWeek: number;
    medium: string;
    restDays: string[];
    variant?: string;
    subOptions?: any;
  }): Promise<{ exam: Exam; tasks: DailyTask[] }> {
    const examId = crypto.randomUUID ? crypto.randomUUID() : `exam_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

    // 1. Fetch / generate syllabus
    const syllabus = await this.fetchSyllabus(params.examName, params.medium, params.variant, params.subOptions);

    // 2. Generate daily tasks
    const tasks = this.generatePlanTasks({
      examId,
      userId: params.userId,
      syllabus,
      examDate: params.examDate,
      daysPerWeek: params.daysPerWeek,
      restDays: params.restDays,
      medium: params.medium,
    });

    // 3. Create Exam object
    const exam: Exam = {
      id: examId,
      user_id: params.userId,
      exam_name: params.examName,
      exam_date: params.examDate,
      hours_per_day: params.hoursPerDay,
      days_per_week: params.daysPerWeek,
      medium: params.medium,
      status: "active",
      syllabus,
      study_plan: { tasks: tasks.map(t => ({ date: t.task_date, topic: t.topic, subject: t.subject })) },
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    // 4. Save both locally and attempt remote sync
    await this.saveExam(exam);
    await this.saveTasks(params.userId, tasks);

    return { exam, tasks };
  }

  /**
   * Topic Confidence Storage
   */
  getTopicConfidenceKey(userId: string): string {
    return `sp_topic_confidence_${userId}`;
  }

  getAllTopicConfidences(userId: string): Record<string, TopicConfidenceRating> {
    try {
      const data = localStorage.getItem(this.getTopicConfidenceKey(userId));
      return data ? JSON.parse(data) : {};
    } catch {
      return {};
    }
  }

  getTopicConfidence(userId: string, topic: string): TopicConfidenceRating | null {
    const all = this.getAllTopicConfidences(userId);
    return all[topic] || null;
  }

  saveTopicConfidence(userId: string, rating: TopicConfidenceRating): void {
    try {
      const all = this.getAllTopicConfidences(userId);
      all[rating.topic] = {
        ...rating,
        updatedAt: new Date().toISOString(),
      };
      localStorage.setItem(this.getTopicConfidenceKey(userId), JSON.stringify(all));
    } catch (e) {
      console.warn("Failed to save topic confidence locally:", e);
    }
  }

  saveMultipleTopicConfidences(userId: string, ratings: TopicConfidenceRating[]): void {
    try {
      const all = this.getAllTopicConfidences(userId);
      const now = new Date().toISOString();
      ratings.forEach((r) => {
        all[r.topic] = {
          ...r,
          updatedAt: now,
        };
      });
      localStorage.setItem(this.getTopicConfidenceKey(userId), JSON.stringify(all));
    } catch (e) {
      console.warn("Failed to save multiple topic confidences locally:", e);
    }
  }

  /**
   * Study Sessions Storage with dual-write to Supabase + LocalStorage fallback
   */
  async recordStudySession(params: {
    userId: string;
    examId?: string;
    durationMinutes: number;
    sessionType?: string;
    topic?: string | null;
    startedAt?: string;
    completedAt?: string;
  }): Promise<void> {
    const session = {
      id: crypto.randomUUID ? crypto.randomUUID() : `sess_${Date.now()}`,
      user_id: params.userId,
      exam_id: params.examId || "00000000-0000-0000-0000-000000000000",
      duration_minutes: params.durationMinutes,
      session_type: params.sessionType || "pomodoro",
      started_at: params.startedAt || new Date().toISOString(),
      completed_at: params.completedAt || new Date().toISOString(),
      topic: params.topic || null,
    };

    // Save locally
    try {
      const key = `sp_study_sessions_${params.userId}`;
      const existingStr = localStorage.getItem(key);
      const list = existingStr ? JSON.parse(existingStr) : [];
      list.push(session);
      localStorage.setItem(key, JSON.stringify(list));
    } catch (e) {
      console.warn("Failed to save study session locally:", e);
    }

    // Attempt remote save
    try {
      await supabase.from("study_sessions").insert(session as any);
    } catch (e) {
      console.warn("Failed to save study session to Supabase:", e);
    }
  }
}

export const studyDataService = new StudyDataService();
