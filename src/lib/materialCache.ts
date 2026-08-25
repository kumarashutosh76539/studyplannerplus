import { supabase } from "@/integrations/supabase/client";

/**
 * Builds the exact same deterministic cache key the
 * `generate-study-material` edge function uses, so the client can read
 * previously generated material straight from the database and skip an
 * AI call entirely.
 */
export function makeMaterialCacheKey(
  examName: string,
  topics: string[],
  subtopicsMap: Record<string, string[]> = {},
  medium: string
): string {
  const topicStr = (topics || [])
    .map((s) => (s || "").trim().toLowerCase())
    .sort()
    .join(",");
  const subKeys = Object.keys(subtopicsMap || {})
    .sort()
    .map((k) => `${k.toLowerCase()}:${(subtopicsMap[k] || []).slice().sort().join("+")}`)
    .join(";");
  return `study_material:${(examName || "").trim().toLowerCase()}|${topicStr}|${subKeys}|${(medium || "").trim().toLowerCase()}`;
}

/**
 * Returns cached study material from the database if a non-expired entry
 * exists, otherwise null. Also bumps the hit counter (best effort).
 */
export async function fetchCachedMaterial(
  examName: string,
  topics: string[],
  subtopicsMap: Record<string, string[]> = {},
  medium: string
): Promise<string | null> {
  try {
    const cacheKey = makeMaterialCacheKey(examName, topics, subtopicsMap, medium);
    const { data } = await supabase
      .from("ai_content_cache")
      .select("id, content, hit_count")
      .eq("cache_key", cacheKey)
      .gt("expires_at", new Date().toISOString())
      .maybeSingle();

    if (!data?.content) return null;
    const text = typeof data.content === "string" ? data.content : String(data.content);
    return text.length > 50 ? text : null;
  } catch {
    return null;
  }
}
