import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export const useAvatar = () => {
  const { user } = useAuth();
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [initials, setInitials] = useState("U");

  useEffect(() => {
    if (user) fetchAvatar();
  }, [user]);

  const fetchAvatar = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("profiles")
      .select("avatar_url, full_name")
      .eq("user_id", user.id)
      .single();
    if ((data as any)?.avatar_url) {
      setAvatarUrl((data as any).avatar_url);
    }
    const name = (data as any)?.full_name || user.email?.split("@")[0] || "";
    const parts = name.trim().split(/\s+/);
    setInitials(
      parts.length >= 2
        ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
        : (parts[0]?.[0] || "U").toUpperCase()
    );
  };

  const uploadAvatar = async (file: File): Promise<string | null> => {
    if (!user) return null;
    if (file.size > 30 * 1024) {
      throw new Error(`Profile picture must be 30KB or smaller. Your file is ${(file.size / 1024).toFixed(1)}KB.`);
    }
    const ext = file.name.split(".").pop();
    const path = `${user.id}/avatar.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from("avatars")
      .upload(path, file, { upsert: true });

    if (uploadError) throw uploadError;

    const { data: urlData } = supabase.storage
      .from("avatars")
      .getPublicUrl(path);

    const url = `${urlData.publicUrl}?t=${Date.now()}`;

    await supabase
      .from("profiles")
      .update({ avatar_url: url } as any)
      .eq("user_id", user.id);

    setAvatarUrl(url);
    return url;
  };

  return { avatarUrl, initials, uploadAvatar, refetch: fetchAvatar };
};
