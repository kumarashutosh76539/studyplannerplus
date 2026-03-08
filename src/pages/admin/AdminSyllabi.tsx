import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Plus, Pencil, Trash2, BookOpen, Search } from "lucide-react";
import { format } from "date-fns";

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

interface OfficialSyllabus {
  id: string;
  exam_name: string;
  syllabus: any;
  medium: string;
  created_at: string;
  updated_at: string;
}

const AdminSyllabi = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [syllabi, setSyllabi] = useState<OfficialSyllabus[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<OfficialSyllabus | null>(null);
  const [formExam, setFormExam] = useState("");
  const [formMedium, setFormMedium] = useState("english");
  const [formJson, setFormJson] = useState("");
  const [saving, setSaving] = useState(false);

  const fetchSyllabi = async () => {
    const { data } = await supabase
      .from("official_syllabi")
      .select("*")
      .order("updated_at", { ascending: false });
    setSyllabi(data || []);
    setLoading(false);
  };

  useEffect(() => { fetchSyllabi(); }, []);

  const handleOpenAdd = () => {
    setEditing(null);
    setFormExam("");
    setFormMedium("english");
    setFormJson(JSON.stringify({
      subjects: [
        {
          name: "Subject Name",
          topics: [
            { name: "Topic 1", subtopics: ["Subtopic A", "Subtopic B"] }
          ]
        }
      ]
    }, null, 2));
    setDialogOpen(true);
  };

  const handleOpenEdit = (s: OfficialSyllabus) => {
    setEditing(s);
    setFormExam(s.exam_name);
    setFormMedium(s.medium);
    setFormJson(JSON.stringify(s.syllabus, null, 2));
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!formExam || !formJson) {
      toast({ title: "Fill all fields", variant: "destructive" });
      return;
    }

    let parsed;
    try {
      parsed = JSON.parse(formJson);
      if (!parsed.subjects || !Array.isArray(parsed.subjects)) throw new Error("Invalid structure");
    } catch {
      toast({ title: "Invalid JSON", description: "Must have { subjects: [...] } structure", variant: "destructive" });
      return;
    }

    setSaving(true);
    try {
      if (editing) {
        const { error } = await supabase
          .from("official_syllabi")
          .update({ syllabus: parsed, medium: formMedium, updated_by: user?.id, updated_at: new Date().toISOString() })
          .eq("id", editing.id);
        if (error) throw error;
        toast({ title: "Syllabus updated ✅" });
      } else {
        const { error } = await supabase
          .from("official_syllabi")
          .insert({ exam_name: formExam, syllabus: parsed, medium: formMedium, updated_by: user?.id });
        if (error) throw error;
        toast({ title: "Syllabus added ✅" });
      }
      setDialogOpen(false);
      fetchSyllabi();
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
    fetchSyllabi();
  };

  const filtered = syllabi.filter((s) =>
    s.exam_name.toLowerCase().includes(search.toLowerCase())
  );

  const existingExams = syllabi.map((s) => s.exam_name);
  const availableExams = EXAMS.filter((e) => !existingExams.includes(e));

  if (loading) {
    return <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-display font-bold">Official Syllabi ({syllabi.length})</h2>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={handleOpenAdd} className="gradient-primary h-9 text-sm">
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
              <div>
                <label className="text-xs font-medium mb-1 block">Syllabus JSON</label>
                <Textarea
                  value={formJson}
                  onChange={(e) => setFormJson(e.target.value)}
                  rows={15}
                  className="font-mono text-xs"
                  placeholder='{"subjects": [...]}'
                />
                <p className="text-[10px] text-muted-foreground mt-1">
                  Format: {"{"} "subjects": [{"{"} "name": "Subject", "topics": [{"{"} "name": "Topic", "subtopics": ["a","b"] {"}"}] {"}"}] {"}"}
                </p>
              </div>
              <Button onClick={handleSave} disabled={saving} className="w-full h-10 gradient-primary">
                {saving ? <><Loader2 className="animate-spin mr-2 h-4 w-4" /> Saving...</> : "Save Syllabus"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input placeholder="Search exams..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-10 h-10" />
      </div>

      {filtered.length === 0 ? (
        <Card className="border-0 shadow-sm">
          <CardContent className="py-12 text-center">
            <BookOpen className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">No official syllabi yet. Add one to override AI-generated syllabi.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((s) => {
            const subjectCount = s.syllabus?.subjects?.length || 0;
            return (
              <Card key={s.id} className="border-0 shadow-sm">
                <CardContent className="p-4 flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-display font-bold text-sm">{s.exam_name}</h3>
                      <Badge variant="outline" className="text-[10px]">{s.medium}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {subjectCount} subjects · Updated {format(new Date(s.updated_at), "dd MMM yyyy")}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="ghost" size="icon" onClick={() => handleOpenEdit(s)}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => handleDelete(s.id)} className="text-destructive">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default AdminSyllabi;
