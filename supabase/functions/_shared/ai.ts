import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

let cachedKeys: { lovable?: string | null; gemini?: string | null; at: number } | null = null;
const CACHE_MS = 30_000;

export class AIProviderError extends Error {
  status: number;
  provider: string;

  constructor(message: string, status: number, provider: string) {
    super(message);
    this.name = "AIProviderError";
    this.status = status;
    this.provider = provider;
  }
}

function providerMessage(text: string, status: number, provider: string): string {
  if (status === 402) {
    try {
      const parsed = JSON.parse(text);
      const message = parsed?.message || parsed?.error?.message || parsed?.error;
      const detail = typeof message === "string" && message.trim() ? `${message.trim()}. ` : "";
      return `${detail}The app owner needs to add AI credits in Lovable.`;
    } catch {
      return "Study material generation is paused because AI credits are exhausted. The app owner needs to add AI credits in Lovable.";
    }
  }

  try {
    const parsed = JSON.parse(text);
    const message = parsed?.message || parsed?.error?.message || parsed?.error;
    if (typeof message === "string" && message.trim()) return message.trim();
  } catch { /* use safe status message */ }

  if (status === 401) return "The AI service is not configured correctly. Please contact support.";
  if (status === 403) return `${provider} is currently unavailable for this app. Please contact support.`;
  if (status === 429) return "The AI service is busy. Please wait a moment and try again.";
  if (status >= 500) return "The AI service is temporarily unavailable. Please try again shortly.";
  return "The AI request could not be completed. Please try again.";
}

async function getKeys() {
  const now = Date.now();
  if (cachedKeys && now - cachedKeys.at < CACHE_MS) return cachedKeys;
  const envLovable = Deno.env.get("LOVABLE_API_KEY") || null;
  const envGemini = Deno.env.get("GEMINI_API_KEY") || null;
  let lovable = envLovable;
  let gemini = envGemini;
  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );
    const { data } = await supabase.from("app_api_keys").select("key_name, key_value");
    for (const row of data || []) {
      if (row.key_name === "LOVABLE_API_KEY" && row.key_value) lovable = row.key_value;
      if (row.key_name === "GEMINI_API_KEY" && row.key_value) gemini = row.key_value;
    }
  } catch (_) { /* fallback to env */ }
  cachedKeys = { lovable, gemini, at: now };
  return cachedKeys;
}

async function logUsage(entry: {
  function_name: string;
  provider: string;
  model?: string;
  success: boolean;
  status_code?: number;
  error?: string;
  user_id?: string | null;
}) {
  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );
    await supabase.from("ai_usage_log").insert(entry);
  } catch (_) { /* ignore */ }
}

export async function callAI(body: any, functionName: string, userId?: string | null): Promise<Response> {
  const keys = await getKeys();
  const model = body?.model || "unknown";
  if (keys.lovable) {
    try {
      const resp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          "Lovable-API-Key": keys.lovable,
          "X-Lovable-AIG-SDK": "fetch",
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });
      if (resp.ok) {
        logUsage({ function_name: functionName, provider: "lovable", model, success: true, status_code: resp.status, user_id: userId });
        return resp;
      }
      const txt = await resp.text().catch(() => "");
      logUsage({ function_name: functionName, provider: "lovable", model, success: false, status_code: resp.status, error: txt.slice(0, 500), user_id: userId });
      // A malformed payload will also fail at the backup provider. Provider-specific
      // authentication, access, and credit failures should still use the backup.
      if (resp.status === 400) {
        throw new AIProviderError(providerMessage(txt, resp.status, "Lovable AI"), resp.status, "lovable");
      }
      console.log("Lovable AI unavailable:", resp.status, "- using Gemini fallback");
    } catch (e) {
      if (e instanceof AIProviderError) throw e;
      logUsage({ function_name: functionName, provider: "lovable", model, success: false, error: String(e).slice(0, 500), user_id: userId });
      console.log("Lovable AI error, fallback:", e);
    }
  }
  if (!keys.gemini) {
    logUsage({ function_name: functionName, provider: "gemini", model, success: false, error: "No Gemini API key", user_id: userId });
    throw new AIProviderError("No AI service is currently available. Please contact support.", 503, "gemini");
  }
  const geminiModel = body.model?.includes("flash") ? "gemini-2.5-flash" : "gemini-2.5-pro";
  const resp = await fetch("https://generativelanguage.googleapis.com/v1beta/openai/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${keys.gemini}`, "Content-Type": "application/json" },
    body: JSON.stringify({ ...body, model: geminiModel }),
  });
  if (!resp.ok) {
    const t = await resp.text();
    logUsage({ function_name: functionName, provider: "gemini", model: geminiModel, success: false, status_code: resp.status, error: t.slice(0, 500), user_id: userId });
    console.error("Gemini error:", resp.status, t);
    throw new AIProviderError(providerMessage(t, resp.status, "Gemini"), resp.status, "gemini");
  }
  logUsage({ function_name: functionName, provider: "gemini", model: geminiModel, success: true, status_code: resp.status, user_id: userId });
  return resp;
}
