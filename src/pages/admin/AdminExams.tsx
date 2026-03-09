import { useEffect, useState, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Plus, Pencil, Trash2, Search, X, ChevronDown, ChevronUp, BookOpen, GraduationCap, Users, Calendar } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

interface Subject {
  name: string;
  topics: { name: string; subtopics: string[] }[];
}

interface ExamRecord {
  id: string;
  exam_name: string;
  exam_date: string;
  medium: string;
  hours_per_day: number;
  days_per_week: number;
  status: string;
  syllabus: { subjects: Subject[] } | null;
  study_plan: any;
  user_id: string;
  created_at: string;
  updated_at: string;
  profile?: { full_name: string | null } | null;
}

// ─── Subject Form Builder (reused from AdminSyllabi pattern) ───
const SubjectFormBuilder = ({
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
          <div
            className="flex items-center gap-2 p-3 bg-muted/30 cursor-pointer"
            onClick={() => setExpandedSubject(expandedSubject === si ? null : si)}
          >
            {expandedSubject === si ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
            <span className="text-sm font-semibold flex-1">{subject.name || `Subject ${si + 1}`}</span>
            <span className="text-[10px] text-muted-foreground font-medium">{subject.topics.length} topics</span>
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
                className="h-9 text-sm font-semibold"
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
                    placeholder="Subtopics (comma separated)"
                    value={topic.subtopics.join(", ")}
                    onChange={(e) => updateSubtopics(si, ti, e.target.value)}
                    className="h-8 text-xs text-muted-foreground"
                  />
                </div>
              ))}

              <Button type="button" variant="ghost" size="sm" onClick={() => addTopic(si)} className="text-xs h-7 text-primary font-semibold">
                <Plus className="h-3 w-3 mr-1" /> Add Topic
              </Button>
            </div>
          )}
        </div>
      ))}

      <Button type="button" variant="outline" onClick={addSubject} className="w-full h-9 text-sm font-semibold">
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

    if (line === trimmed && !trimmed.startsWith("-") && !trimmed.startsWith("•")) {
      const name = trimmed.replace(/^#+\s*/, "").replace(/^[\d]+[.)]\s*/, "");
      if (name) {
        currentSubject = { name, topics: [] };
        subjects.push(currentSubject);
        currentTopic = null;
      }
    } else if (
      (line.startsWith("  ") && !line.startsWith("    ")) ||
      trimmed.startsWith("-") ||
      trimmed.startsWith("•")
    ) {
      const name = trimmed.replace(/^[-•]\s*/, "").replace(/^[\d]+[.)]\s*/, "");
      if (name && currentSubject) {
        currentTopic = { name, subtopics: [] };
        currentSubject.topics.push(currentTopic);
      }
    } else if (line.startsWith("    ") || trimmed.startsWith("--") || trimmed.startsWith("••")) {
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
    Natural Numbers, Whole Numbers
  Algebra
    Linear Equations, Quadratic Equations
Hindi
  Grammar
    Sandhi, Samas`;

const EXAM_NAMES = [
  "JEE Main", "JEE Advanced", "NEET", "GATE",
  "UPSC CSE", "UPSC IES", "UPPSC PCS", "BPSC", "MPPSC", "RPSC RAS",
  "SSC CGL", "SSC CHSL", "SSC MTS", "SSC GD Constable", "SSC CPO",
  "IBPS PO", "IBPS Clerk", "SBI PO", "SBI Clerk", "RBI Grade B",
  "RRB NTPC", "RRB Group D", "RRB ALP", "RRB JE",
  "UPTET", "CTET", "SUPER TET",
  "UP Police Constable (UPP)", "UP SI", "UP Lekhpal",
  "NDA", "CDS", "AFCAT", "CAT", "CLAT",
  "UGC NET", "CSIR NET",
];

const AdminExams = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [exams, setExams] = useState<ExamRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  // Form state
  const [formExam, setFormExam] = useState("");
  const [customExamName, setCustomExamName] = useState("");
  const [formDate, setFormDate] = useState("");
  const [formMedium, setFormMedium] = useState("english");
  const [formHours, setFormHours] = useState(4);
  const [formDays, setFormDays] = useState(6);
  const [subjects, setSubjects] = useState<Subject[]>([{ name: "", topics: [{ name: "", subtopics: [""] }] }]);
  const [textInput, setTextInput] = useState("");
  const [inputMode, setInputMode] = useState<string>("form");
  const [editingId, setEditingId] = useState<string | null>(null);

  // View syllabus dialog
  const [viewDialog, setViewDialog] = useState(false);
  const [viewingExam, setViewingExam] = useState<ExamRecord | null>(null);

  const fetchExams = async () => {
    // Get all exams (admin has SELECT on all via RLS)
    const { data, error } = await supabase
      .from("exams")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching exams:", error);
      setLoading(false);
      return;
    }

    // Get profiles for user names
    const userIds = [...new Set((data || []).map((e: any) => e.user_id))];
    let profileMap: Record<string, string> = {};
    if (userIds.length > 0) {
      const { data: profiles } = await supabase
        .from("profiles")
        .select("user_id, full_name")
        .in("user_id", userIds);
      if (profiles) {
        profiles.forEach((p: any) => { profileMap[p.user_id] = p.full_name || "Unknown"; });
      }
    }

    const enriched = (data || []).map((e: any) => ({
      ...e,
      profile: { full_name: profileMap[e.user_id] || null },
    }));

    setExams(enriched as ExamRecord[]);
    setLoading(false);
  };

  useEffect(() => { fetchExams(); }, []);

  const handleOpenAdd = () => {
    setEditingId(null);
    setFormExam("");
    setCustomExamName("");
    setFormDate("");
    setFormMedium("english");
    setFormHours(4);
    setFormDays(6);
    setSubjects([{ name: "", topics: [{ name: "", subtopics: [""] }] }]);
    setTextInput("");
    setInputMode("form");
    setDialogOpen(true);
  };

  const handleOpenEdit = (exam: ExamRecord) => {
    setEditingId(exam.id);
    setFormExam(exam.exam_name);
    setCustomExamName("");
    setFormDate(exam.exam_date);
    setFormMedium(exam.medium);
    setFormHours(exam.hours_per_day);
    setFormDays(exam.days_per_week);
    setSubjects(exam.syllabus?.subjects || [{ name: "", topics: [{ name: "", subtopics: [""] }] }]);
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
      toast({ title: "Could not parse", description: "Follow the format: Subject → Topic → Subtopic", variant: "destructive" });
      return;
    }
    setSubjects(parsed);
    setInputMode("form");
    toast({ title: `Parsed ${parsed.length} subjects ✅` });
  };

  const handleSave = async () => {
    const examName = formExam === "__custom__" ? customExamName.trim() : formExam;
    if (!examName) {
      toast({ title: "Enter exam name", variant: "destructive" });
      return;
    }
    if (!formDate) {
      toast({ title: "Select exam date", variant: "destructive" });
      return;
    }

    const validSubjects = subjects.filter((s) => s.name.trim());
    const cleaned = validSubjects.map((s) => ({
      name: s.name.trim(),
      topics: s.topics
        .filter((t) => t.name.trim())
        .map((t) => ({
          name: t.name.trim(),
          subtopics: t.subtopics.filter((st) => st.trim()),
        })),
    }));

    const syllabus = cleaned.length > 0 ? { subjects: cleaned } : null;

    setSaving(true);
    try {
      if (editingId) {
        const { error } = await supabase
          .from("exams")
          .update({
            exam_name: examName,
            exam_date: formDate,
            medium: formMedium,
            hours_per_day: formHours,
            days_per_week: formDays,
            syllabus,
          })
          .eq("id", editingId);
        if (error) throw error;
        toast({ title: "Exam updated ✅" });
      } else {
        // Admin creates exam assigned to themselves (template)
        const { error } = await supabase
          .from("exams")
          .insert({
            exam_name: examName,
            exam_date: formDate,
            medium: formMedium,
            hours_per_day: formHours,
            days_per_week: formDays,
            syllabus,
            user_id: user!.id,
            status: "active",
          });
        if (error) throw error;
        toast({ title: "Exam created ✅" });
      }
      setDialogOpen(false);
      fetchExams();
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this exam? This will also remove associated tasks and data.")) return;
    const { error } = await supabase.from("exams").delete().eq("id", id);
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "Exam deleted" });
    fetchExams();
  };

  // Group exams by exam_name for summary
  const examGroups = useMemo(() => {
    const groups: Record<string, ExamRecord[]> = {};
    exams.forEach((e) => {
      if (!groups[e.exam_name]) groups[e.exam_name] = [];
      groups[e.exam_name].push(e);
    });
    return groups;
  }, [exams]);

  const filteredExams = exams.filter((e) =>
    e.exam_name.toLowerCase().includes(search.toLowerCase()) ||
    (e.profile?.full_name || "").toLowerCase().includes(search.toLowerCase())
  );

  if (loading) {
    return <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  }

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
        <h2 className="text-lg md:text-xl font-display font-bold">Exam Management</h2>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={handleOpenAdd} className="gradient-primary h-9 text-xs md:text-sm w-full sm:w-auto font-bold">
              <Plus className="h-4 w-4 mr-1" /> Add Exam
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="font-display font-bold">{editingId ? "Edit" : "Create"} Exam</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 mt-2">
              {/* Exam Name */}
              <div>
                <label className="text-xs font-semibold mb-1 block text-foreground">Exam Name</label>
                {editingId ? (
                  <Input value={formExam} disabled className="h-10 font-medium" />
                ) : (
                  <>
                    <Select value={formExam} onValueChange={setFormExam}>
                      <SelectTrigger className="h-10 font-medium"><SelectValue placeholder="Select exam..." /></SelectTrigger>
                      <SelectContent className="max-h-60">
                        {EXAM_NAMES.map((e) => (
                          <SelectItem key={e} value={e}>{e}</SelectItem>
                        ))}
                        <SelectItem value="__custom__">✏️ Custom exam name</SelectItem>
                      </SelectContent>
                    </Select>
                    {formExam === "__custom__" && (
                      <Input
                        placeholder="Enter custom exam name..."
                        value={customExamName}
                        onChange={(e) => setCustomExamName(e.target.value)}
                        className="h-10 mt-2 font-medium"
                      />
                    )}
                  </>
                )}
              </div>

              {/* Exam Date */}
              <div>
                <label className="text-xs font-semibold mb-1 block text-foreground">Exam Date / Expected Date</label>
                <Input
                  type="date"
                  value={formDate}
                  onChange={(e) => setFormDate(e.target.value)}
                  className="h-10 font-medium"
                />
              </div>

              {/* Medium */}
              <div>
                <label className="text-xs font-semibold mb-1 block text-foreground">Medium</label>
                <Select value={formMedium} onValueChange={setFormMedium}>
                  <SelectTrigger className="h-10 font-medium"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="english">English</SelectItem>
                    <SelectItem value="hindi">Hindi</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Study Config */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold mb-1 block text-foreground">Hours/Day</label>
                  <Input
                    type="number"
                    min={1}
                    max={16}
                    value={formHours}
                    onChange={(e) => setFormHours(Number(e.target.value))}
                    className="h-10 font-medium"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold mb-1 block text-foreground">Days/Week</label>
                  <Input
                    type="number"
                    min={1}
                    max={7}
                    value={formDays}
                    onChange={(e) => setFormDays(Number(e.target.value))}
                    className="h-10 font-medium"
                  />
                </div>
              </div>

              {/* Syllabus Input */}
              <div>
                <label className="text-xs font-semibold mb-2 block text-foreground">Syllabus (Optional)</label>
                <Tabs value={inputMode} onValueChange={setInputMode}>
                  <TabsList className="w-full h-9">
                    <TabsTrigger value="form" className="text-xs font-semibold flex-1">📝 Form Builder</TabsTrigger>
                    <TabsTrigger value="text" className="text-xs font-semibold flex-1">📋 Paste Text</TabsTrigger>
                  </TabsList>
                  <TabsContent value="form" className="mt-3">
                    <SubjectFormBuilder subjects={subjects} onChange={setSubjects} />
                  </TabsContent>
                  <TabsContent value="text" className="mt-3 space-y-2">
                    <Textarea
                      placeholder={TEXT_PLACEHOLDER}
                      value={textInput}
                      onChange={(e) => setTextInput(e.target.value)}
                      rows={10}
                      className="text-xs font-mono"
                    />
                    <Button type="button" onClick={handleParseText} className="w-full h-9 text-xs font-bold">
                      Parse & Preview
                    </Button>
                  </TabsContent>
                </Tabs>
              </div>

              <Button onClick={handleSave} disabled={saving} className="w-full h-11 gradient-primary font-bold text-sm">
                {saving ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : null}
                {editingId ? "Update Exam" : "Create Exam"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
        <Card className="border-0 shadow-sm">
          <CardContent className="p-3">
            <div className="flex items-center gap-2 mb-1">
              <GraduationCap className="h-4 w-4 text-primary" />
              <span className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider">Total Exams</span>
            </div>
            <p className="text-xl font-display font-black">{exams.length}</p>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm">
          <CardContent className="p-3">
            <div className="flex items-center gap-2 mb-1">
              <BookOpen className="h-4 w-4 text-secondary" />
              <span className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider">Unique Exams</span>
            </div>
            <p className="text-xl font-display font-black">{Object.keys(examGroups).length}</p>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm">
          <CardContent className="p-3">
            <div className="flex items-center gap-2 mb-1">
              <Users className="h-4 w-4 text-accent" />
              <span className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider">With Syllabus</span>
            </div>
            <p className="text-xl font-display font-black">{exams.filter((e) => e.syllabus?.subjects?.length).length}</p>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm">
          <CardContent className="p-3">
            <div className="flex items-center gap-2 mb-1">
              <Calendar className="h-4 w-4 text-success" />
              <span className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider">Active</span>
            </div>
            <p className="text-xl font-display font-black">{exams.filter((e) => e.status === "active").length}</p>
          </CardContent>
        </Card>
      </div>

      {/* Search */}
      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search exams or users..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9 h-10 font-medium"
        />
      </div>

      {/* Exams List */}
      <div className="space-y-2">
        {filteredExams.length === 0 ? (
          <Card className="border-0 shadow-sm">
            <CardContent className="p-8 text-center">
              <GraduationCap className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
              <p className="text-sm font-semibold text-muted-foreground">No exams found</p>
            </CardContent>
          </Card>
        ) : (
          filteredExams.map((exam) => (
            <Card key={exam.id} className="border-0 shadow-sm hover:shadow-md transition-shadow">
              <CardContent className="p-3 md:p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <h3 className="text-sm font-bold text-foreground">{exam.exam_name}</h3>
                      <Badge variant={exam.status === "active" ? "default" : "secondary"} className="text-[9px] h-5 font-semibold">
                        {exam.status}
                      </Badge>
                      <Badge variant="outline" className="text-[9px] h-5 font-medium">
                        {exam.medium}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-3 text-[11px] text-muted-foreground font-medium">
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {format(new Date(exam.exam_date), "dd MMM yyyy")}
                      </span>
                      <span>{exam.hours_per_day}h/day • {exam.days_per_week}d/wk</span>
                      {exam.profile?.full_name && (
                        <span className="flex items-center gap-1">
                          <Users className="h-3 w-3" />
                          {exam.profile.full_name}
                        </span>
                      )}
                    </div>
                    {exam.syllabus?.subjects && (
                      <div className="flex items-center gap-1 mt-1.5 flex-wrap">
                        <BookOpen className="h-3 w-3 text-primary" />
                        <span className="text-[10px] text-primary font-semibold">
                          {exam.syllabus.subjects.length} subjects, {exam.syllabus.subjects.reduce((a, s) => a + s.topics.length, 0)} topics
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-1 flex-shrink-0">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => { setViewingExam(exam); setViewDialog(true); }}
                      title="View syllabus"
                    >
                      <BookOpen className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => handleOpenEdit(exam)}
                      title="Edit"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-destructive hover:text-destructive"
                      onClick={() => handleDelete(exam.id)}
                      title="Delete"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* View Syllabus Dialog */}
      <Dialog open={viewDialog} onOpenChange={setViewDialog}>
        <DialogContent className="max-w-lg max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display font-bold">{viewingExam?.exam_name} — Syllabus</DialogTitle>
          </DialogHeader>
          {viewingExam?.syllabus?.subjects ? (
            <div className="space-y-3 mt-2">
              {viewingExam.syllabus.subjects.map((subj, si) => (
                <div key={si} className="border border-border rounded-lg p-3">
                  <h4 className="text-sm font-bold text-foreground mb-2">{subj.name}</h4>
                  <div className="space-y-1.5">
                    {subj.topics.map((topic, ti) => (
                      <div key={ti} className="ml-2 pl-2 border-l-2 border-primary/20">
                        <p className="text-xs font-semibold text-foreground">{topic.name}</p>
                        {topic.subtopics.length > 0 && (
                          <p className="text-[10px] text-muted-foreground mt-0.5 font-medium">
                            {topic.subtopics.join(" • ")}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground font-medium py-4 text-center">No syllabus data</p>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminExams;
