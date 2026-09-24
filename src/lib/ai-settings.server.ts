/**
 * Which AI provider the content factory uses.
 * Provider + model live in `site_settings`; the private key lives in `job_secrets`
 * (server-only table), so it never reaches the browser.
 */
import { supabaseAdmin } from "@/integrations/supabase/client.server";

export type Provider = "lovable" | "openai" | "gemini" | "openrouter";

const KEY_NAME = "factory_api_key";

export const PROVIDER_ENDPOINTS: Record<Provider, string> = {
  lovable: "https://ai.gateway.lovable.dev/v1/chat/completions",
  openai: "https://api.openai.com/v1/chat/completions",
  gemini: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
  openrouter: "https://openrouter.ai/api/v1/chat/completions",
};

export const DEFAULT_MODELS: Record<Provider, string> = {
  lovable: "openai/gpt-5.6-sol",
  openai: "gpt-4.1",
  gemini: "gemini-2.5-flash",
  openrouter: "nvidia/nemotron-3-ultra-550b-a55b:free",
};

/** Optional server-side fallback keys (set as project secrets). */
const ENV_KEYS: Partial<Record<Provider, string>> = {
  openrouter: "OPENROUTER_API_KEY",
  openai: "OPENAI_API_KEY",
  gemini: "GEMINI_API_KEY",
};


async function setting(key: string): Promise<string | null> {
  const { data } = await supabaseAdmin.from("site_settings").select("value").eq("key", key).maybeSingle();
  return (data as { value: string | null } | null)?.value ?? null;
}

/** Resolved runtime config for a generation call. */
export async function aiRuntime(): Promise<{ provider: Provider; model: string; endpoint: string; apiKey: string }> {
  const raw = (await setting("ai_provider")) as Provider | null;
  const provider: Provider = raw && raw in PROVIDER_ENDPOINTS ? raw : "lovable";
  const model = (await setting("ai_model")) || DEFAULT_MODELS[provider];

  let apiKey = process.env["LOVABLE_API_KEY"] ?? "";
  if (provider !== "lovable") {
    const { data } = await supabaseAdmin.from("job_secrets").select("token").eq("name", KEY_NAME).maybeSingle();
    apiKey = (data as { token: string } | null)?.token ?? "";
    if (!apiKey) {
      const envName = ENV_KEYS[provider];
      apiKey = (envName ? process.env[envName] : "") ?? "";
    }
    if (!apiKey) throw new Error("لم يتم حفظ مفتاح الـ API الخاص — افتح تبويب المصنع واحفظه");
  }
  if (!apiKey) throw new Error("مفتاح الذكاء الاصطناعي غير مهيّأ");

  return { provider, model, endpoint: PROVIDER_ENDPOINTS[provider], apiKey };
}

/** Admin view: provider, model, and whether a private key is stored (never the key itself). */
export async function readAiSettings() {
  const raw = (await setting("ai_provider")) as Provider | null;
  const provider: Provider = raw && raw in PROVIDER_ENDPOINTS ? raw : "lovable";
  const { data } = await supabaseAdmin.from("job_secrets").select("name").eq("name", KEY_NAME).maybeSingle();
  return {
    provider,
    model: (await setting("ai_model")) || DEFAULT_MODELS[provider],
    hasKey: !!data || !!(ENV_KEYS[provider] && process.env[ENV_KEYS[provider]!]),
    defaults: DEFAULT_MODELS,
  };
}

export async function writeAiSettings(input: { provider: Provider; model: string; apiKey?: string | null }) {
  const now = new Date().toISOString();
  await supabaseAdmin
    .from("site_settings")
    .upsert(
      [
        { key: "ai_provider", value: input.provider, updated_at: now },
        { key: "ai_model", value: input.model || DEFAULT_MODELS[input.provider], updated_at: now },
      ] as never,
      { onConflict: "key" },
    );

  if (typeof input.apiKey === "string" && input.apiKey.trim()) {
    await supabaseAdmin
      .from("job_secrets")
      .upsert({ name: KEY_NAME, token: input.apiKey.trim() } as never, { onConflict: "name" });
  } else if (input.apiKey === null) {
    await supabaseAdmin.from("job_secrets").delete().eq("name", KEY_NAME);
  }
  return readAiSettings();
}
