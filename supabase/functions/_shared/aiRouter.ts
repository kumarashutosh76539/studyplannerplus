import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { callAI } from "./ai.ts";

export interface AIRouterConfig {
  useCase: 'quiz_easy' | 'quiz_medium' | 'quiz_hard' | 'study_material' | 'mock_test' | 'flashcards' | 'hints' | 'explanation' | 'doubt_solver' | 'daily_plan';
  featureType: 'study_material' | 'quiz' | 'mock_test' | 'flashcards' | 'doubt_solver';
  userId: string;
  stream?: boolean;
}

export interface UsageLimitResult {
  can_use: boolean;
  message: string;
  plan: string;
  daily_used?: number;
  daily_limit?: number;
  monthly_used?: number;
  monthly_limit?: number;
}

let cachedModels: Map<string, {model: string, provider: string}> | null = null;
let cacheExpiry = 0;
const CACHE_TTL_MS = 60000; // 1 minute

async function getModelForUseCase(useCase: string): Promise<{model: string, provider: string}> {
  const now = Date.now();
  if (cachedModels && now < cacheExpiry) {
    const cached = cachedModels.get(useCase);
    if (cached) return cached;
  }

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );

  const { data: configs } = await supabase
    .from("ai_model_config")
    .select("model_key, model_name, provider, use_cases")
    .eq("is_active", true);

  const newCache = new Map<string, {model: string, provider: string}>();
  
  for (const config of configs || []) {
    for (const uc of config.use_cases || []) {
      newCache.set(uc, {
        model: config.model_name,
        provider: config.provider
      });
    }
  }

  cachedModels = newCache;
  cacheExpiry = now + CACHE_TTL_MS;

  const result = cachedModels.get(useCase);
  if (!result) {
    // Fallback to powerful model if not configured
    return { model: "gemini-2.5-pro", provider: "gemini" };
  }

  return result;
}

export async function checkUsageLimit(userId: string, featureType: string): Promise<UsageLimitResult> {
  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );

  const { data, error } = await supabase.rpc("check_usage_limit", {
    p_user_id: userId,
    p_feature_type: featureType
  });

  if (error) {
    console.error("Usage limit check error:", error);
    // Allow on error to not block users
    return {
      can_use: true,
      message: "Usage check bypassed due to error",
      plan: "unknown"
    };
  }

  return data as UsageLimitResult;
}

export async function routeAICall(
  config: AIRouterConfig,
  messages: any[],
  tools?: any[],
  toolChoice?: any
): Promise<Response> {
  // Check usage limit first
  const usageCheck = await checkUsageLimit(config.userId, config.featureType);
  
  if (!usageCheck.can_use) {
    // Return upgrade prompt instead of error
    return new Response(
      JSON.stringify({
        error: "USAGE_LIMIT_EXCEEDED",
        message: usageCheck.message,
        plan: usageCheck.plan,
        daily_used: usageCheck.daily_used,
        daily_limit: usageCheck.daily_limit,
        monthly_used: usageCheck.monthly_used,
        monthly_limit: usageCheck.monthly_limit,
        upgrade_required: true
      }),
      {
        status: 429,
        headers: { "Content-Type": "application/json" }
      }
    );
  }

  // Get appropriate model for use case
  const modelConfig = await getModelForUseCase(config.useCase);

  // Build request body
  const body: any = {
    model: modelConfig.provider === 'lovable' ? 'google/gemini-2.5-flash' : modelConfig.model,
    messages,
  };

  if (tools) body.tools = tools;
  if (toolChoice) body.tool_choice = toolChoice;
  if (config.stream) body.stream = true;

  // Call AI with selected model
  return await callAI(body, `routed_${config.featureType}`, config.userId);
}

// Helper function to get model info for logging
export async function getModelInfo(useCase: string): Promise<{model: string, provider: string}> {
  return await getModelForUseCase(useCase);
}
