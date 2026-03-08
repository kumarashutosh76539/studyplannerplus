import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Search, Pencil, Trash2, Ban, ShieldCheck, UserX, UserCheck, Filter } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

interface AuthUser {
  id: string;
  email: string;
  created_at: string;
  banned_until?: string | null;
  last_sign_in_at?: string | null;
}

interface Profile {
  user_id: string;
  full_name: string | null;
  phone_number: string | null;
  date_of_birth: string | null;
  created_at: string;
}

interface ExamInfo {
  user_id: string;
  exam_name: string;
  status: string;
}

type FilterStatus = "all" | "active" | "banned";

const AdminUsers = () => {
  const { session } = useAuth();
  const { toast } = useToast();
  const [authUsers, setAuthUsers] = useState<AuthUser[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [exams, setExams] = useState<ExamInfo[]>([]);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState<FilterStatus>("all");
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  // Edit dialog
  const [editDialog, setEditDialog] = useState(false);
  const [editUserId, setEditUserId] = useState("");
  const [editName, setEditName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editDob, setEditDob] = useState("");
  const [editSaving, setEditSaving] = useState(false);

  const invokeAdmin = async (body: any) => {
    const { data, error } = await supabase.functions.invoke("admin-users", { body });
    if (error) throw new Error(error.message);
    if (data?.error) throw new Error(data.error);
    return data;
  };

  const fetchAll = async () => {
    try {
      const [usersRes, profilesRes, examsRes] = await Promise.all([
        invokeAdmin({ action: "list_users" }),
        supabase.from("profiles").select("*"),
        supabase.from("exams").select("user_id, exam_name, status"),
      ]);
      setAuthUsers(usersRes.users || []);
      setProfiles(profilesRes.data || []);
      setExams(examsRes.data || []);
    } catch (err: any) {
      toast({ title: "Error loading users", description: err.message, variant: "destructive" });
    }
    setLoading(false);
  };

  useEffect(() => { fetchAll(); }, []);

  const getProfile = (userId: string) => profiles.find((p) => p.user_id === userId);
  const getUserExams = (userId: string) => exams.filter((e) => e.user_id === userId);
  const isBanned = (u: AuthUser) => {
    if (!u.banned_until) return false;
    return new Date(u.banned_until) > new Date();
  };

  const handleEdit = (userId: string) => {
    const profile = getProfile(userId);
    setEditUserId(userId);
    setEditName(profile?.full_name || "");
    setEditPhone(profile?.phone_number || "");
    setEditDob(profile?.date_of_birth || "");
    setEditDialog(true);
  };

  const handleSaveEdit = async () => {
    setEditSaving(true);
    try {
      await invokeAdmin({
        action: "update_user",
        userId: editUserId,
        userData: {
          full_name: editName || null,
          phone_number: editPhone || null,
          date_of_birth: editDob || null,
        },
      });
      toast({ title: "User updated ✅" });
      setEditDialog(false);
      fetchAll();
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    }
    setEditSaving(false);
  };

  const handleDelete = async (userId: string, email: string) => {
    if (!confirm(`Delete user ${email}? This cannot be undone.`)) return;
    setActionLoading(userId);
    try {
      await invokeAdmin({ action: "delete_user", userId });
      toast({ title: "User deleted" });
      fetchAll();
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    }
    setActionLoading(null);
  };

  const handleBan = async (userId: string) => {
    if (!confirm("Block this user? They won't be able to sign in.")) return;
    setActionLoading(userId);
    try {
      await invokeAdmin({ action: "ban_user", userId });
      toast({ title: "User blocked 🚫" });
      fetchAll();
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    }
    setActionLoading(null);
  };

  const handleUnban = async (userId: string) => {
    setActionLoading(userId);
    try {
      await invokeAdmin({ action: "unban_user", userId });
      toast({ title: "User unblocked ✅" });
      fetchAll();
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    }
    setActionLoading(null);
  };

  // Filtering
  const filtered = authUsers.filter((u) => {
    const profile = getProfile(u.id);
    const matchSearch =
      (profile?.full_name || "").toLowerCase().includes(search.toLowerCase()) ||
      (u.email || "").toLowerCase().includes(search.toLowerCase()) ||
      (profile?.phone_number || "").includes(search);
    const matchFilter =
      filterStatus === "all" ||
      (filterStatus === "active" && !isBanned(u)) ||
      (filterStatus === "banned" && isBanned(u));
    return matchSearch && matchFilter;
  });

  if (loading) {
    return <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  }

  return (
    <div>
      <h2 className="text-xl font-display font-bold mb-4">Users ({authUsers.length})</h2>

      {/* Search & Filter */}
      <div className="flex gap-2 mb-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search name, email, phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10 h-10"
          />
        </div>
        <Select value={filterStatus} onValueChange={(v) => setFilterStatus(v as FilterStatus)}>
          <SelectTrigger className="w-32 h-10">
            <Filter className="h-3.5 w-3.5 mr-1" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="banned">Blocked</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* User Cards */}
      <div className="space-y-2">
        {filtered.map((u) => {
          const profile = getProfile(u.id);
          const userExams = getUserExams(u.id);
          const banned = isBanned(u);
          const isLoading = actionLoading === u.id;

          return (
            <Card key={u.id} className={cn("border-0 shadow-sm", banned && "opacity-60 border-l-4 border-l-destructive")}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <h3 className="font-display font-bold text-sm truncate">{profile?.full_name || "No name"}</h3>
                      {banned && <Badge variant="destructive" className="text-[10px]">Blocked</Badge>}
                    </div>
                    <p className="text-xs text-muted-foreground truncate">{u.email}</p>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1.5 text-[11px] text-muted-foreground">
                      {profile?.phone_number && <span>📱 {profile.phone_number}</span>}
                      {profile?.date_of_birth && <span>🎂 {format(new Date(profile.date_of_birth), "dd MMM yyyy")}</span>}
                      <span>📅 Joined {format(new Date(u.created_at), "dd MMM yyyy")}</span>
                      {u.last_sign_in_at && <span>🔑 Last login {format(new Date(u.last_sign_in_at), "dd MMM yy")}</span>}
                    </div>
                    {userExams.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-2">
                        {userExams.map((e, i) => (
                          <Badge key={i} variant="secondary" className="text-[10px]">{e.exam_name}</Badge>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex gap-1 flex-shrink-0">
                    {isLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                    ) : (
                      <>
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleEdit(u.id)} title="Edit">
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        {banned ? (
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-success" onClick={() => handleUnban(u.id)} title="Unblock">
                            <UserCheck className="h-3.5 w-3.5" />
                          </Button>
                        ) : (
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-amber-500" onClick={() => handleBan(u.id)} title="Block">
                            <Ban className="h-3.5 w-3.5" />
                          </Button>
                        )}
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDelete(u.id, u.email)} title="Delete">
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}

        {filtered.length === 0 && (
          <Card className="border-0 shadow-sm">
            <CardContent className="py-12 text-center">
              <p className="text-sm text-muted-foreground">No users found</p>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Edit Dialog */}
      <Dialog open={editDialog} onOpenChange={setEditDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display">Edit User</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 mt-2">
            <div>
              <label className="text-xs font-medium mb-1 block">Full Name</label>
              <Input value={editName} onChange={(e) => setEditName(e.target.value)} className="h-10" />
            </div>
            <div>
              <label className="text-xs font-medium mb-1 block">Phone Number</label>
              <Input value={editPhone} onChange={(e) => setEditPhone(e.target.value)} className="h-10" type="tel" />
            </div>
            <div>
              <label className="text-xs font-medium mb-1 block">Date of Birth</label>
              <Input value={editDob} onChange={(e) => setEditDob(e.target.value)} className="h-10" type="date" />
            </div>
            <Button onClick={handleSaveEdit} disabled={editSaving} className="w-full h-10 gradient-primary">
              {editSaving ? <><Loader2 className="animate-spin mr-2 h-4 w-4" /> Saving...</> : "Save Changes"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminUsers;
