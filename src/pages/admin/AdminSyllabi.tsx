import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Plus, Pencil, Trash2, BookOpen, Search, X, ChevronDown, ChevronUp, RefreshCw } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

const EXAMS = [
  "JEE Main", "JEE Advanced", "NEET", "GATE",
  "UPSC CSE", "UPSC IES", "UPPSC PCS", "BPSC", "MPPSC", "RPSC RAS",
  "SSC CGL", "SSC CHSL", "SSC MTS", "SSC GD Constable", "SSC CPO", "SSC Stenographer",
  "IBPS PO", "IBPS Clerk", "IBPS SO", "SBI PO", "SBI Clerk", "RBI Grade B", "LIC AAO", "NIACL AO",
  "RRB NTPC", "RRB Group D", "RRB ALP", "RRB JE",
  "UPTET", "CTET", "SUPER TET", "KVS PGT/TGT", "NVS PGT/TGT", "DSSSB TGT/PGT",
  "UP Police Constable (UPP)", "UP SI", "UP Lekhpal", "UP VDO", "UP RO/ARO", "UP Junior Assistant",
  "Bihar Police SI", "MP Police Constable", "Rajasthan Police Constable", "Delhi Police Constable",
  "NDA", "CDS", "AFCAT",
  "CAT", "CLAT", "MAT", "XAT",
  "UGC NET", "CSIR NET",
  "DRDO MTS", "FCI Manager", "EPFO Assistant", "ESIC UDC",
];

interface Subject {
  name: string;
  topics: { name: string; subtopics: string[] }[];
}

interface OfficialSyllabus {
  id: string;
  exam_name: string;
  syllabus: { subjects: Subject[] };
  medium: string;
  created_at: string;
  updated_at: string;
}

// ─── Visual Form Builder ───
const SubjectForm = ({
  subjects,
  onChange,
}: {
  subjects: Subject[];
  onChange: (s: Subject[]) => void;
}) => {
  const [expandedSubject, setExpandedSubject] = useState<number | null>(0);

  const addSubject = () => {
    onChange([...subjects, { name: "", topics: [{ name: "", subtopics: [""] }] }]);
    setExpandedSubject(subjects.length);
  };

  const removeSubject = (si: number) => {
    onChange(subjects.filter((_, i) => i !== si));
  };

  const updateSubjectName = (si: number, name: string) => {
    const copy = [...subjects];
    copy[si] = { ...copy[si], name };
    onChange(copy);
  };

  const addTopic = (si: number) => {
    const copy = [...subjects];
    copy[si] = { ...copy[si], topics: [...copy[si].topics, { name: "", subtopics: [""] }] };
    onChange(copy);
  };

  const removeTopic = (si: number, ti: number) => {
    const copy = [...subjects];
    copy[si] = { ...copy[si], topics: copy[si].topics.filter((_, i) => i !== ti) };
    onChange(copy);
  };

  const updateTopicName = (si: number, ti: number, name: string) => {
    const copy = [...subjects];
    copy[si].topics[ti] = { ...copy[si].topics[ti], name };
    onChange(copy);
  };

  const updateSubtopics = (si: number, ti: number, value: string) => {
    const copy = [...subjects];
    copy[si].topics[ti] = {
      ...copy[si].topics[ti],
      subtopics: value.split(",").map((s) => s.trim()).filter(Boolean),
    };
    onChange(copy);
  };

  return (
    <div className="space-y-3">
      {subjects.map((subject, si) => (
        <div key={si} className="border border-border rounded-xl overflow-hidden">
          {/* Subject Header */}
          <div
            className="flex items-center gap-2 p-3 bg-muted/30 cursor-pointer"
            onClick={() => setExpandedSubject(expandedSubject === si ? null : si)}
          >
            {expandedSubject === si ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
            <span className="text-sm font-medium flex-1">{subject.name || `Subject ${si + 1}`}</span>
            <span className="text-[10px] text-muted-foreground">{subject.topics.length} topics</span>
            <button type="button" onClick={(e) => { e.stopPropagation(); removeSubject(si); }} className="text-destructive hover:text-destructive/80 p-1">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          {expandedSubject === si && (
            <div className="p-3 space-y-3">
              <Input
                placeholder="Subject name (e.g. Mathematics)"
                value={subject.name}
                onChange={(e) => updateSubjectName(si, e.target.value)}
                className="h-9 text-sm font-medium"
              />

              {subject.topics.map((topic, ti) => (
                <div key={ti} className="ml-3 pl-3 border-l-2 border-primary/20 space-y-2">
                  <div className="flex items-center gap-2">
                    <Input
                      placeholder={`Topic ${ti + 1} name`}
                      value={topic.name}
                      onChange={(e) => updateTopicName(si, ti, e.target.value)}
                      className="h-8 text-sm flex-1"
                    />
                    <button type="button" onClick={() => removeTopic(si, ti)} className="text-destructive hover:text-destructive/80 p-1">
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                  <Input
                    placeholder="Subtopics (comma separated: Addition, Subtraction, Division)"
                    value={topic.subtopics.join(", ")}
                    onChange={(e) => updateSubtopics(si, ti, e.target.value)}
                    className="h-8 text-xs text-muted-foreground"
                  />
                </div>
              ))}

              <Button type="button" variant="ghost" size="sm" onClick={() => addTopic(si)} className="text-xs h-7 text-primary">
                <Plus className="h-3 w-3 mr-1" /> Add Topic
              </Button>
            </div>
          )}
        </div>
      ))}

      <Button type="button" variant="outline" onClick={addSubject} className="w-full h-9 text-sm">
        <Plus className="h-4 w-4 mr-1" /> Add Subject
      </Button>
    </div>
  );
};

// ─── Text Parser ───
const parseTextToSubjects = (text: string): Subject[] => {
  const subjects: Subject[] = [];
  let currentSubject: Subject | null = null;
  let currentTopic: { name: string; subtopics: string[] } | null = null;

  const lines = text.split("\n").map((l) => l.trimEnd());

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    // Subject: no leading whitespace or starts with #
    if (line === trimmed && !trimmed.startsWith("-") && !trimmed.startsWith("•")) {
      const name = trimmed.replace(/^#+\s*/, "").replace(/^[\d]+[.)]\s*/, "");
      if (name) {
        currentSubject = { name, topics: [] };
        subjects.push(currentSubject);
        currentTopic = null;
      }
    }
    // Topic: 2-4 spaces or starts with - or •
    else if (
      (line.startsWith("  ") && !line.startsWith("    ")) ||
      trimmed.startsWith("-") ||
      trimmed.startsWith("•")
    ) {
      const name = trimmed.replace(/^[-•]\s*/, "").replace(/^[\d]+[.)]\s*/, "");
      if (name && currentSubject) {
        currentTopic = { name, subtopics: [] };
        currentSubject.topics.push(currentTopic);
      }
    }
    // Subtopic: 4+ spaces or starts with -- or ••
    else if (line.startsWith("    ") || trimmed.startsWith("--") || trimmed.startsWith("••")) {
      const name = trimmed.replace(/^[-•]+\s*/, "").replace(/^[\d]+[.)]\s*/, "");
      if (name && currentTopic) {
        currentTopic.subtopics.push(name);
      }
    }
  }

  return subjects;
};

const TEXT_PLACEHOLDER = `Mathematics
  Number System
    Natural Numbers, Whole Numbers, Integers
  Algebra
    Linear Equations, Quadratic Equations
Hindi
  Grammar
    Sandhi, Samas, Upsarg
  Comprehension
    Passage Reading, Summary Writing
General Knowledge
  History
    Ancient India, Medieval India
  Geography
    Indian Rivers, Climate`;

interface AiExamSyllabus {
  exam_name: string;
  medium: string;
  syllabus: { subjects: Subject[] };
  user_count: number;
}

// ─── Main Component ───
const AdminSyllabi = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [syllabi, setSyllabi] = useState<OfficialSyllabus[]>([]);
  const [aiSyllabi, setAiSyllabi] = useState<AiExamSyllabus[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [viewTab, setViewTab] = useState<string>("official");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<OfficialSyllabus | null>(null);
  const [formExam, setFormExam] = useState("");
  const [formMedium, setFormMedium] = useState("english");
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [textInput, setTextInput] = useState("");
  const [inputMode, setInputMode] = useState<string>("form");
  const [saving, setSaving] = useState(false);
  const [viewSyllabusDialog, setViewSyllabusDialog] = useState(false);
  const [viewingSyllabus, setViewingSyllabus] = useState<{ exam_name: string; subjects: Subject[] } | null>(null);
  const [regenerating, setRegenerating] = useState<string | null>(null);

  const fetchAll = async () => {
    const [officialRes, examsRes] = await Promise.all([
      supabase.from("official_syllabi").select("*").order("updated_at", { ascending: false }),
      supabase.from("exams").select("exam_name, medium, syllabus"),
    ]);
    setSyllabi((officialRes.data as unknown as OfficialSyllabus[]) || []);

    // Group AI syllabi by exam_name, pick first syllabus per exam
    const examsData = examsRes.data || [];
    const examMap = new Map<string, AiExamSyllabus>();
    for (const e of examsData) {
      if (!e.syllabus || !(e.syllabus as any)?.subjects) continue;
      const existing = examMap.get(e.exam_name);
      if (existing) {
        existing.user_count++;
      } else {
        examMap.set(e.exam_name, {
          exam_name: e.exam_name,
          medium: e.medium,
          syllabus: e.syllabus as unknown as { subjects: Subject[] },
          user_count: 1,
        });
      }
    }
    setAiSyllabi(Array.from(examMap.values()).sort((a, b) => b.user_count - a.user_count));
    setLoading(false);
  };

  useEffect(() => { fetchAll(); }, []);

  const handleOpenAdd = () => {
    setEditing(null);
    setFormExam("");
    setFormMedium("english");
    setSubjects([{ name: "", topics: [{ name: "", subtopics: [""] }] }]);
    setTextInput("");
    setInputMode("form");
    setDialogOpen(true);
  };

  const handleOpenEdit = (s: OfficialSyllabus) => {
    setEditing(s);
    setFormExam(s.exam_name);
    setFormMedium(s.medium);
    setSubjects(s.syllabus?.subjects || []);
    setTextInput("");
    setInputMode("form");
    setDialogOpen(true);
  };

  const handleParseText = () => {
    if (!textInput.trim()) {
      toast({ title: "Enter text first", variant: "destructive" });
      return;
    }
    const parsed = parseTextToSubjects(textInput);
    if (parsed.length === 0) {
      toast({ title: "Could not parse", description: "Follow the format: Subject → Topic (indented) → Subtopic (more indented)", variant: "destructive" });
      return;
    }
    setSubjects(parsed);
    setInputMode("form");
    toast({ title: `Parsed ${parsed.length} subjects ✅`, description: "Review and edit below" });
  };

  const handleSave = async () => {
    if (!formExam) {
      toast({ title: "Select an exam", variant: "destructive" });
      return;
    }
    const validSubjects = subjects.filter((s) => s.name.trim());
    if (validSubjects.length === 0) {
      toast({ title: "Add at least one subject", variant: "destructive" });
      return;
    }

    // Clean up empty entries
    const cleaned = validSubjects.map((s) => ({
      name: s.name.trim(),
      topics: s.topics
        .filter((t) => t.name.trim())
        .map((t) => ({
          name: t.name.trim(),
          subtopics: t.subtopics.filter((st) => st.trim()),
        })),
    }));

    setSaving(true);
    try {
      const syllabus = { subjects: cleaned };
      if (editing) {
        const { error } = await supabase
          .from("official_syllabi")
          .update({ syllabus, medium: formMedium, updated_by: user?.id, updated_at: new Date().toISOString() })
          .eq("id", editing.id);
        if (error) throw error;
        toast({ title: "Syllabus updated ✅" });
      } else {
        const { error } = await supabase
          .from("official_syllabi")
          .insert({ exam_name: formExam, syllabus, medium: formMedium, updated_by: user?.id });
        if (error) throw error;
        toast({ title: "Syllabus added ✅" });
      }
      setDialogOpen(false);
      fetchAll();
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this syllabus?")) return;
    await supabase.from("official_syllabi").delete().eq("id", id);
    toast({ title: "Deleted" });
    fetchAll();
  };

  const officialExamNames = syllabi.map((s) => s.exam_name);
  const filteredOfficial = syllabi.filter((s) =>
    s.exam_name.toLowerCase().includes(search.toLowerCase())
  );
  const filteredAi = aiSyllabi.filter((s) =>
    s.exam_name.toLowerCase().includes(search.toLowerCase())
  );

  const existingExams = syllabi.map((s) => s.exam_name);
  const availableExams = EXAMS.filter((e) => !existingExams.includes(e));

  const handleViewSyllabus = (examName: string, subjects: Subject[]) => {
    setViewingSyllabus({ exam_name: examName, subjects });
    setViewSyllabusDialog(true);
  };

  const handleAdoptAiSyllabus = (ai: AiExamSyllabus) => {
    setEditing(null);
    setFormExam(ai.exam_name);
    setFormMedium(ai.medium);
    setSubjects(ai.syllabus.subjects || []);
    setTextInput("");
    setInputMode("form");
    setDialogOpen(true);
  };

  const handleRegenerateAiSyllabus = async (ai: AiExamSyllabus) => {
    if (!confirm(`Regenerate AI syllabus for "${ai.exam_name}"? This will update the syllabus for all users studying this exam.`)) return;
    setRegenerating(ai.exam_name);
    try {
      // Find one exam id for this exam_name to update
      const { data: exams } = await supabase
        .from("exams")
        .select("id")
        .eq("exam_name", ai.exam_name)
        .limit(1);
      if (!exams || exams.length === 0) throw new Error("No exam found");

      const { data, error } = await supabase.functions.invoke("generate-syllabus", {
        body: { examName: ai.exam_name, examId: exams[0].id, medium: ai.medium },
      });
      if (error) throw error;

      // Update all exams with this name to use the new syllabus
      const newSyllabus = data?.syllabus;
      if (newSyllabus) {
        await supabase
          .from("exams")
          .update({ syllabus: newSyllabus })
          .eq("exam_name", ai.exam_name);
      }

      toast({ title: "Syllabus regenerated ✅", description: `Updated for all ${ai.user_count} user(s) studying ${ai.exam_name}` });
      fetchAll();
    } catch (error: any) {
      toast({ title: "Regeneration failed", description: error.message, variant: "destructive" });
    } finally {
      setRegenerating(null);
    }
  };

  if (loading) {
    return <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  }

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
        <h2 className="text-lg md:text-xl font-display font-bold">Syllabi Management</h2>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={handleOpenAdd} className="gradient-primary h-9 text-xs md:text-sm w-full sm:w-auto">
              <Plus className="h-4 w-4 mr-1" /> Add Syllabus
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="font-display">{editing ? "Edit" : "Add"} Official Syllabus</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 mt-2">
              <div>
                <label className="text-xs font-medium mb-1 block">Exam</label>
                {editing ? (
                  <Input value={formExam} disabled className="h-10" />
                ) : (
                  <Select value={formExam} onValueChange={setFormExam}>
                    <SelectTrigger className="h-10"><SelectValue placeholder="Select exam..." /></SelectTrigger>
                    <SelectContent className="max-h-60">
                      {availableExams.map((e) => (
                        <SelectItem key={e} value={e}>{e}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>
              <div>
                <label className="text-xs font-medium mb-1 block">Medium</label>
                <Select value={formMedium} onValueChange={setFormMedium}>
                  <SelectTrigger className="h-10"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="english">English</SelectItem>
                    <SelectItem value="hindi">Hindi</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Tabs value={inputMode} onValueChange={setInputMode}>
                <TabsList className="w-full">
                  <TabsTrigger value="form" className="flex-1 text-xs">📝 Form Builder</TabsTrigger>
                  <TabsTrigger value="text" className="flex-1 text-xs">📄 Text Input</TabsTrigger>
                </TabsList>
                <TabsContent value="form" className="mt-3">
                  <SubjectForm subjects={subjects} onChange={setSubjects} />
                </TabsContent>
                <TabsContent value="text" className="mt-3 space-y-3">
                  <Textarea value={textInput} onChange={(e) => setTextInput(e.target.value)} rows={12} className="text-xs font-mono" placeholder={TEXT_PLACEHOLDER} />
                  <div className="bg-muted/50 rounded-lg p-3 text-[11px] text-muted-foreground space-y-1">
                    <p className="font-medium text-foreground">Format Guide:</p>
                    <p><strong>Subject</strong> — no spaces before it</p>
                    <p><strong>&nbsp;&nbsp;Topic</strong> — 2 spaces or start with -</p>
                    <p><strong>&nbsp;&nbsp;&nbsp;&nbsp;Subtopic</strong> — 4 spaces or start with --</p>
                  </div>
                  <Button type="button" onClick={handleParseText} className="w-full h-9 text-sm" variant="outline">
                    Parse & Preview in Form Builder →
                  </Button>
                </TabsContent>
              </Tabs>
              {subjects.filter((s) => s.name.trim()).length > 0 && (
                <div className="bg-muted/30 rounded-lg p-3">
                  <p className="text-[10px] font-medium text-muted-foreground mb-2">PREVIEW: {subjects.filter((s) => s.name.trim()).length} subjects</p>
                  <div className="space-y-1">
                    {subjects.filter((s) => s.name.trim()).map((s, i) => (
                      <div key={i} className="text-xs">
                        <span className="font-medium">{s.name}</span>
                        <span className="text-muted-foreground"> · {s.topics.filter((t) => t.name.trim()).length} topics</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <Button onClick={handleSave} disabled={saving} className="w-full h-10 gradient-primary">
                {saving ? <><Loader2 className="animate-spin mr-2 h-4 w-4" /> Saving...</> : "Save Syllabus"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* View Syllabus Dialog */}
      <Dialog open={viewSyllabusDialog} onOpenChange={setViewSyllabusDialog}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display">{viewingSyllabus?.exam_name} — Syllabus</DialogTitle>
          </DialogHeader>
          {viewingSyllabus && (
            <div className="space-y-4 mt-2">
              {viewingSyllabus.subjects.map((s, si) => (
                <div key={si} className="border border-border rounded-xl p-3">
                  <h4 className="font-display font-bold text-sm mb-2">{s.name}</h4>
                  <div className="space-y-2 ml-2">
                    {s.topics.map((t, ti) => (
                      <div key={ti} className="border-l-2 border-primary/20 pl-3">
                        <p className="text-xs font-medium">{t.name}</p>
                        {t.subtopics.length > 0 && (
                          <p className="text-[11px] text-muted-foreground mt-0.5">{t.subtopics.join(", ")}</p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Search */}
      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input placeholder="Search exams..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-10 h-10" />
      </div>

      {/* Tabs: Official vs AI-Generated */}
      <Tabs value={viewTab} onValueChange={setViewTab} className="mb-4">
        <TabsList className="w-full">
          <TabsTrigger value="official" className="flex-1 text-xs">✅ Official ({syllabi.length})</TabsTrigger>
          <TabsTrigger value="ai" className="flex-1 text-xs">📝 Auto-Generated ({aiSyllabi.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="official" className="mt-4">
          {filteredOfficial.length === 0 ? (
            <Card className="border-0 shadow-sm">
              <CardContent className="py-12 text-center">
                <BookOpen className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
                <p className="text-sm text-muted-foreground">No official syllabi yet.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {filteredOfficial.map((s) => {
                const subjectCount = s.syllabus?.subjects?.length || 0;
                return (
                   <Card key={s.id} className="border-0 shadow-sm">
                     <CardContent className="p-3 md:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                       <div className="flex-1 min-w-0 cursor-pointer" onClick={() => handleViewSyllabus(s.exam_name, s.syllabus?.subjects || [])}>
                         <div className="flex items-center gap-1.5 md:gap-2 mb-1 flex-wrap">
                           <h3 className="font-display font-bold text-xs md:text-sm">{s.exam_name}</h3>
                           <Badge variant="outline" className="text-[9px] md:text-[10px]">{s.medium}</Badge>
                           <Badge className="text-[9px] md:text-[10px] bg-success/10 text-success border-success/20">Official</Badge>
                         </div>
                         <p className="text-[11px] md:text-xs text-muted-foreground">
                           {subjectCount} subjects · Updated {format(new Date(s.updated_at), "dd MMM yyyy")}
                         </p>
                       </div>
                       <div className="flex gap-1 flex-shrink-0">
                         <Button variant="ghost" size="icon" className="h-7 w-7 md:h-8 md:w-8" onClick={() => handleOpenEdit(s)}>
                           <Pencil className="h-3 w-3 md:h-3.5 md:w-3.5" />
                         </Button>
                         <Button variant="ghost" size="icon" className="h-7 w-7 md:h-8 md:w-8 text-destructive" onClick={() => handleDelete(s.id)}>
                           <Trash2 className="h-3 w-3 md:h-3.5 md:w-3.5" />
                         </Button>
                       </div>
                     </CardContent>
                   </Card>
                );
              })}
            </div>
          )}
        </TabsContent>

        <TabsContent value="ai" className="mt-4">
          {filteredAi.length === 0 ? (
            <Card className="border-0 shadow-sm">
              <CardContent className="py-12 text-center">
                <BookOpen className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
                <p className="text-sm text-muted-foreground">No auto-generated syllabi found from user exams.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {filteredAi.map((ai) => {
                const subjectCount = ai.syllabus?.subjects?.length || 0;
                const hasOfficial = officialExamNames.includes(ai.exam_name);
                return (
                  <Card key={ai.exam_name} className="border-0 shadow-sm">
                    <CardContent className="p-3 md:p-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex-1 min-w-0 cursor-pointer" onClick={() => handleViewSyllabus(ai.exam_name, ai.syllabus?.subjects || [])}>
                          <div className="flex items-center gap-1.5 md:gap-2 mb-1 flex-wrap">
                            <h3 className="font-display font-bold text-xs md:text-sm">{ai.exam_name}</h3>
                            <Badge variant="outline" className="text-[9px] md:text-[10px]">{ai.medium}</Badge>
                            <Badge variant="secondary" className="text-[9px] md:text-[10px]">📝 Auto</Badge>
                            {hasOfficial && <Badge className="text-[9px] md:text-[10px] bg-success/10 text-success border-success/20">Has Official</Badge>}
                          </div>
                          <p className="text-[11px] md:text-xs text-muted-foreground">
                            {subjectCount} subjects · {ai.user_count} user{ai.user_count > 1 ? "s" : ""} studying
                          </p>
                        </div>
                        <div className="flex gap-1 flex-shrink-0 flex-wrap">
                          <Button variant="outline" size="sm" className="text-[10px] md:text-xs h-7 md:h-8" onClick={() => handleViewSyllabus(ai.exam_name, ai.syllabus?.subjects || [])}>
                            View
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            className="text-[10px] md:text-xs h-7 md:h-8"
                            disabled={regenerating === ai.exam_name}
                            onClick={() => handleRegenerateAiSyllabus(ai)}
                          >
                            {regenerating === ai.exam_name ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : <RefreshCw className="h-3 w-3 mr-1" />}
                            Regen
                          </Button>
                          <Button
                            size="sm"
                            className="text-[10px] md:text-xs h-7 md:h-8 gradient-primary"
                            onClick={() => handleAdoptAiSyllabus(ai)}
                          >
                            {hasOfficial ? "Update" : "Official"}
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default AdminSyllabi;
