// School Student Mode Configuration
// For Class 6-12 students (CBSE, UP Board, Bihar Board, ICSE, etc.)

export const SCHOOL_CLASSES = [
  { value: "6", label: "Class 6" },
  { value: "7", label: "Class 7" },
  { value: "8", label: "Class 8" },
  { value: "9", label: "Class 9" },
  { value: "10", label: "Class 10" },
  { value: "11", label: "Class 11" },
  { value: "12", label: "Class 12" },
] as const;

export const SCHOOL_BOARDS = [
  { value: "CBSE", label: "CBSE" },
  { value: "UP Board", label: "UP Board (UPMSP)" },
  { value: "Bihar Board", label: "Bihar Board (BSEB)" },
  { value: "ICSE", label: "ICSE" },
  { value: "Maharashtra Board", label: "Maharashtra Board" },
  { value: "MP Board", label: "MP Board (MPBSE)" },
  { value: "Rajasthan Board", label: "Rajasthan Board (RBSE)" },
  { value: "Other State Board", label: "Other State Board" },
] as const;

export const SCHOOL_MEDIUMS = [
  { value: "English", label: "English" },
  { value: "Hindi", label: "Hindi" },
  { value: "Hinglish", label: "Hinglish (Mix)" },
] as const;

export interface SchoolModeSettings {
  isSchoolStudent: boolean;
  class?: string;
  board?: string;
  medium?: string;
}

export const DEFAULT_SCHOOL_SETTINGS: SchoolModeSettings = {
  isSchoolStudent: false,
};

// Helper to check if user is in school mode
export function isSchoolMode(settings?: SchoolModeSettings): boolean {
  return settings?.isSchoolStudent === true;
}

// Helper to get school mode display text
export function getSchoolModeLabel(settings?: SchoolModeSettings): string {
  if (!settings?.isSchoolStudent) return "";
  const parts = [];
  if (settings.class) parts.push(`Class ${settings.class}`);
  if (settings.board) parts.push(settings.board);
  if (settings.medium) parts.push(`(${settings.medium})`);
  return parts.join(" • ");
}

// AI Prompt helper for school mode
export function getSchoolModePromptContext(settings?: SchoolModeSettings): string {
  if (!settings?.isSchoolStudent) return "";
  
  const board = settings.board || "CBSE";
  const cls = settings.class || "10";
  const medium = settings.medium || "English";
  
  return `
[IMPORTANT: School Student Context]
- Student: Class ${cls}, ${board}
- Language: ${medium}
- Follow NCERT/SCERT syllabus pattern for ${board}
- Use simple, student-friendly language suitable for Class ${cls} level
- Structure answers in exam format (2/5 marks style)
- Include real-life examples where relevant
- Use bullet points and bold keywords
- Keep paragraphs short and clear
`;
}
