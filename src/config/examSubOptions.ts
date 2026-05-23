// Dynamic conditional sub-options for specific exams
// These appear after the user selects a variant (Paper/Tier/Stage)

export interface SubOptionDropdown {
  type: "dropdown";
  key: string;
  label: string;
  placeholder: string;
  options: string[];
  required?: boolean;
  showWhen?: string[];
}

export interface SubOptionToggle {
  type: "toggle";
  key: string;
  label: string;
  description?: string;
  options: { value: string; label: string; description?: string }[];
  required?: boolean;
  /** Only show this sub-option when the parent variant includes one of these values */
  showWhen?: string[];
}

export interface SubOptionCheckboxes {
  type: "checkboxes";
  key: string;
  label: string;
  description?: string;
  options: { value: string; label: string }[];
  minSelect?: number;
  required?: boolean;
  showWhen?: string[];
}

export type SubOption = SubOptionDropdown | SubOptionToggle | SubOptionCheckboxes;

export interface ExamSubOptionsConfig {
  subOptions: SubOption[];
}

const INDIAN_LANGUAGES = [
  "Hindi", "English", "Sanskrit", "Urdu", "Punjabi", "Bengali", "Tamil",
  "Telugu", "Kannada", "Malayalam", "Marathi", "Gujarati", "Odia", "Assamese",
  "Manipuri", "Nepali", "Maithili", "Dogri", "Kashmiri", "Konkani", "Sindhi", "Bodo", "Santhali",
];

export const EXAM_SUB_OPTIONS: Record<string, ExamSubOptionsConfig> = {
  "CTET": {
    subOptions: [
      {
        type: "toggle",
        key: "paper2_subject",
        label: "Paper 2 — Subject Group",
        description: "Choose your teaching subject specialization",
        options: [
          { value: "Maths & Science", label: "Maths & Science", description: "Mathematics & Science subjects" },
          { value: "Social Science", label: "Social Science", description: "History, Geography, Civics & Economics" },
        ],
        required: true,
        showWhen: ["Paper 2"],
      },
      {
        type: "dropdown",
        key: "language_1",
        label: "Language 1",
        placeholder: "Select Language 1...",
        options: INDIAN_LANGUAGES,
        required: true,
      },
      {
        type: "dropdown",
        key: "language_2",
        label: "Language 2",
        placeholder: "Select Language 2...",
        options: INDIAN_LANGUAGES,
        required: true,
      },
    ],
  },
  "UPTET": {
    subOptions: [
      {
        type: "toggle",
        key: "paper2_subject",
        label: "Paper 2 — Subject Group",
        description: "Choose your teaching subject specialization",
        options: [
          { value: "Maths & Science", label: "Maths & Science", description: "गणित एवं विज्ञान" },
          { value: "Social Science", label: "Social Science", description: "सामाजिक अध्ययन" },
        ],
        required: true,
        showWhen: ["Paper 2"],
      },
      {
        type: "dropdown",
        key: "language_1",
        label: "Language 1",
        placeholder: "Select Language 1...",
        options: ["Hindi", "English", "Sanskrit", "Urdu"],
        required: true,
      },
      {
        type: "dropdown",
        key: "language_2",
        label: "Language 2",
        placeholder: "Select Language 2...",
        options: ["Hindi", "English", "Sanskrit", "Urdu"],
        required: true,
      },
    ],
  },
  "SUPER TET": {
    subOptions: [
      {
        type: "checkboxes",
        key: "subjects",
        label: "Choose Your Subjects",
        description: "Select subjects you want to prepare for",
        options: [
          { value: "Hindi", label: "Hindi (हिंदी)" },
          { value: "English", label: "English" },
          { value: "Sanskrit", label: "Sanskrit (संस्कृत)" },
          { value: "Mathematics", label: "Mathematics (गणित)" },
          { value: "Science", label: "Science (विज्ञान)" },
          { value: "Social Science", label: "Social Science (सामाजिक विज्ञान)" },
          { value: "Child Psychology", label: "Child Psychology (बाल मनोविज्ञान)" },
          { value: "Teaching Methodology", label: "Teaching Methodology (शिक्षण विधि)" },
          { value: "General Knowledge", label: "General Knowledge (सामान्य ज्ञान)" },
          { value: "Logical Reasoning", label: "Logical Reasoning (तार्किक ज्ञान)" },
          { value: "Computer", label: "Computer (कम्प्यूटर)" },
          { value: "Environmental Studies", label: "EVS (पर्यावरण अध्ययन)" },
        ],
        minSelect: 1,
        required: true,
      },
    ],
  },
  "KVS PGT/TGT": {
    subOptions: [
      {
        type: "dropdown",
        key: "teaching_subject",
        label: "Teaching Subject",
        placeholder: "Select your subject...",
        options: [
          "Hindi", "English", "Mathematics", "Physics", "Chemistry", "Biology",
          "History", "Geography", "Political Science", "Economics", "Commerce",
          "Computer Science", "Physical Education",
        ],
        required: true,
      },
    ],
  },
  "NVS PGT/TGT": {
    subOptions: [
      {
        type: "dropdown",
        key: "teaching_subject",
        label: "Teaching Subject",
        placeholder: "Select your subject...",
        options: [
          "Hindi", "English", "Mathematics", "Physics", "Chemistry", "Biology",
          "History", "Geography", "Political Science", "Economics", "Commerce",
          "Computer Science", "Music", "Art", "Physical Education",
        ],
        required: true,
      },
    ],
  },
  "UP TGT/PGT": {
    subOptions: [
      {
        type: "dropdown",
        key: "tgt_subject",
        label: "TGT Subject",
        placeholder: "Select TGT teaching subject...",
        options: [
          "Hindi", "English", "Sanskrit", "Urdu", "Mathematics", "Science",
          "Social Science", "Home Science", "Physical Education", "Art",
          "Music (Vocal)", "Music (Instrumental)", "Agriculture", "Commerce",
          "Biology", "Pali", "Sewing", "Drawing",
        ],
        required: true,
        showWhen: ["TGT"],
      },
      {
        type: "dropdown",
        key: "pgt_subject",
        label: "PGT Subject",
        placeholder: "Select PGT teaching subject...",
        options: [
          "Hindi", "English", "Sanskrit", "Urdu", "Mathematics", "Physics",
          "Chemistry", "Biology", "History", "Geography", "Civics", "Economics",
          "Sociology", "Psychology", "Commerce", "Home Science", "Agriculture",
          "Physical Education", "Logic", "Military Science", "Art",
          "Music (Vocal)", "Music (Instrumental)", "Pali", "Persian",
        ],
        required: true,
        showWhen: ["PGT"],
      },
    ],
  },
  "DSSSB TGT/PGT": {
    subOptions: [
      {
        type: "dropdown",
        key: "teaching_subject",
        label: "Teaching Subject",
        placeholder: "Select your subject...",
        options: [
          "Hindi", "English", "Mathematics", "Physics", "Chemistry", "Biology",
          "History", "Geography", "Political Science", "Economics", "Commerce",
          "Computer Science", "Physical Education", "Sanskrit", "Urdu", "Punjabi",
        ],
        required: true,
      },
    ],
  },
  "UGC NET": {
    subOptions: [
      {
        type: "dropdown",
        key: "net_subject",
        label: "Paper 2 Subject",
        placeholder: "Select your subject...",
        options: [
          "Hindi", "English", "Sanskrit", "Urdu", "History", "Political Science",
          "Economics", "Commerce", "Education", "Psychology", "Sociology",
          "Philosophy", "Geography", "Computer Science", "Management",
          "Law", "Public Administration", "Library Science", "Mass Communication",
          "Mathematics", "Physics", "Chemistry", "Environmental Science",
          "Home Science", "Labour Welfare", "Music", "Visual Arts",
        ],
        required: true,
        showWhen: ["Paper 2", "Paper 1 + Paper 2"],
      },
    ],
  },
  "CSIR NET": {
    subOptions: [
      {
        type: "toggle",
        key: "csir_subject",
        label: "Choose Your Subject",
        options: [
          { value: "Life Sciences", label: "Life Sciences" },
          { value: "Chemical Sciences", label: "Chemical Sciences" },
          { value: "Physical Sciences", label: "Physical Sciences" },
          { value: "Mathematical Sciences", label: "Mathematical Sciences" },
        ],
        required: true,
      },
    ],
  },
  "GATE": {
    subOptions: [], // GATE variant already acts as subject selector
  },
  "UPSC CSE": {
    subOptions: [
      {
        type: "dropdown",
        key: "optional_subject",
        label: "Optional Subject (for Mains)",
        placeholder: "Select optional subject...",
        options: [
          "Agriculture", "Animal Husbandry & Veterinary Science", "Anthropology",
          "Botany", "Chemistry", "Civil Engineering", "Commerce & Accountancy",
          "Economics", "Electrical Engineering", "Geography", "Geology",
          "History", "Law", "Management", "Mathematics", "Mechanical Engineering",
          "Medical Science", "Philosophy", "Physics", "Political Science & IR",
          "Psychology", "Public Administration", "Sociology", "Statistics", "Zoology",
          "Hindi Literature", "English Literature", "Sanskrit Literature",
          "Urdu Literature", "Tamil Literature", "Telugu Literature",
        ],
        required: false,
        showWhen: ["Mains", "Prelims + Mains"],
      },
    ],
  },
  "REET (Rajasthan)": {
    subOptions: [
      {
        type: "dropdown",
        key: "language_1",
        label: "Language 1",
        placeholder: "Select Language 1...",
        options: ["Hindi", "English", "Sanskrit", "Urdu", "Punjabi", "Sindhi", "Gujarati"],
        required: true,
      },
      {
        type: "dropdown",
        key: "language_2",
        label: "Language 2",
        placeholder: "Select Language 2...",
        options: ["Hindi", "English", "Sanskrit", "Urdu", "Punjabi", "Sindhi", "Gujarati"],
        required: true,
      },
      {
        type: "toggle",
        key: "level2_subject",
        label: "Level 2 — Subject Group",
        description: "Choose your teaching specialisation",
        options: [
          { value: "Maths & Science", label: "Maths & Science" },
          { value: "Social Studies", label: "Social Studies" },
          { value: "Language", label: "Language (Hindi/English/Sanskrit/Urdu)" },
        ],
        required: true,
        showWhen: ["Level 2", "Both Levels"],
      },
    ],
  },
  "HTET (Haryana)": {
    subOptions: [
      {
        type: "dropdown",
        key: "teaching_subject",
        label: "Teaching Subject (TGT/PGT)",
        placeholder: "Select your subject...",
        options: [
          "Hindi", "English", "Mathematics", "Science", "Social Studies", "Sanskrit",
          "Punjabi", "Urdu", "Physics", "Chemistry", "Biology", "History", "Geography",
          "Political Science", "Economics", "Commerce", "Computer Science", "Physical Education",
        ],
        required: true,
        showWhen: ["Level 2 (TGT)", "Level 3 (PGT)"],
      },
    ],
  },
  "MPSC (Maharashtra)": {
    subOptions: [
      {
        type: "dropdown",
        key: "optional_subject",
        label: "Optional Subject (Mains)",
        placeholder: "Select optional subject...",
        options: [
          "Marathi Literature", "History", "Geography", "Public Administration",
          "Political Science", "Sociology", "Economics", "Law", "Anthropology",
          "Psychology", "Philosophy", "Mathematics", "Agriculture",
        ],
        required: false,
        showWhen: ["Mains", "Prelims + Mains"],
      },
    ],
  },
  "CAT": {
    subOptions: [
      {
        type: "checkboxes",
        key: "target_colleges",
        label: "Target Colleges (optional)",
        description: "Helps tailor mock difficulty",
        options: [
          { value: "IIM A/B/C", label: "IIM A / B / C" },
          { value: "IIM L/I/K", label: "IIM L / I / K" },
          { value: "New IIMs", label: "Newer IIMs" },
          { value: "FMS / MDI / SPJIMR", label: "FMS / MDI / SPJIMR" },
          { value: "IITs / NITIE", label: "IITs (DMS) / NITIE" },
          { value: "Other Top B-Schools", label: "Other Top B-Schools" },
        ],
        minSelect: 0,
        required: false,
      },
    ],
  },
  "CA Intermediate": {
    subOptions: [
      {
        type: "checkboxes",
        key: "focus_papers",
        label: "Focus Papers (optional)",
        description: "Pick papers you want extra emphasis on",
        options: [
          { value: "Advanced Accounting", label: "Advanced Accounting" },
          { value: "Corporate & Other Laws", label: "Corporate & Other Laws" },
          { value: "Taxation", label: "Taxation (DT + IDT)" },
          { value: "Cost & Management Accounting", label: "Cost & Management Accounting" },
          { value: "Auditing & Ethics", label: "Auditing & Ethics" },
          { value: "Financial Management & SM", label: "Financial Management & SM" },
        ],
        minSelect: 0,
        required: false,
      },
    ],
  },
};


/**
 * Check if a sub-option should be visible given the current variant selection
 */
export const shouldShowSubOption = (subOption: SubOption, selectedVariants: string[]): boolean => {
  if (!subOption.showWhen || subOption.showWhen.length === 0) return true;
  return subOption.showWhen.some((v) => selectedVariants.includes(v));
};

/**
 * Check if all required visible sub-options have been filled
 */
export const areSubOptionsComplete = (
  config: ExamSubOptionsConfig | undefined,
  selectedVariants: string[],
  values: Record<string, string | string[]>
): boolean => {
  if (!config) return true;
  return config.subOptions
    .filter((so) => so.required && shouldShowSubOption(so, selectedVariants))
    .every((so) => {
      const val = values[so.key];
      if (Array.isArray(val)) return val.length >= (so.type === "checkboxes" ? (so.minSelect || 1) : 1);
      return !!val;
    });
};

/**
 * Build a display string from sub-option values for the exam name
 */
export const buildSubOptionSuffix = (
  config: ExamSubOptionsConfig | undefined,
  selectedVariants: string[],
  values: Record<string, string | string[]>
): string => {
  if (!config) return "";
  const parts: string[] = [];
  config.subOptions
    .filter((so) => shouldShowSubOption(so, selectedVariants))
    .forEach((so) => {
      const val = values[so.key];
      if (!val) return;
      if (Array.isArray(val) && val.length > 0) {
        // For checkboxes, don't add to name (too long), pass as metadata
      } else if (typeof val === "string" && val) {
        parts.push(val);
      }
    });
  return parts.join(", ");
};
