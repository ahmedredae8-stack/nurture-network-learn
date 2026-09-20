import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { KeyRound, Loader2, Save } from "lucide-react";
import { getAiSettings, saveAiSettings } from "@/lib/ai-settings.functions";

const inp = "w-full px-3 py-2 rounded-xl border-2 border-input bg-background font-bold text-sm";

const PROVIDERS = [
  { id: "lovable", label: "مفتاح لوفابل (مدمج)" },
  { id: "openai", label: "OpenAI" },
  { id: "gemini", label: "Google Gemini" },
  { id: "openrouter", label: "OpenRouter" },
] as const;

type Provider = (typeof PROVIDERS)[number]["id"];

/** Lets the admin switch the factory between the built-in key and a private API key. */
export function AiKeyPanel() {
  const read = useServerFn(getAiSettings);
  const write = useServerFn(saveAiSettings);
  const [provider, setProvider] = useState<Provider | "">("");
  const [model, setModel] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [busy, setBusy] = useState(false);

  const q = useQuery({
    queryKey: ["ai-settings"],
    queryFn: async () => {
      const s = await read({ data: undefined });
      setProvider((p) => p || (s.provider as Provider));
      setModel((m) => m || s.model);
      return s;
    },
  });

  async function save() {
    if (!provider) return;
    setBusy(true);
    try {
      const s = await write({ data: { provider, model, apiKey: apiKey.trim() ? apiKey.trim() : undefined } });
      setApiKey("");
      setModel(s.model);
      toast.success("تم الحفظ");
      void q.refetch();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "تعذّر الحفظ");
    } finally {
      setBusy(false);
    }
  }

  async function clearKey() {
    setBusy(true);
    try {
      await write({ data: { provider: "lovable", model: model || "", apiKey: null } });
      setProvider("lovable");
      toast.success("رجعنا لمفتاح لوفابل");
      void q.refetch();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-2xl border-2 border-border bg-card p-4 space-y-3">
      <div className="text-sm font-extrabold text-primary flex items-center gap-1">
        <KeyRound className="w-4 h-4" /> مفتاح الذكاء الاصطناعي للمصنع
      </div>
      <p className="text-[10px] font-bold text-muted-foreground leading-5">
        استخدم مفتاح لوفابل المدمج، أو اختر مزوّداً وضع مفتاحك الخاص. المفتاح يُحفظ على الخادم فقط ولا يظهر مرة أخرى.
      </p>

      {q.isLoading ? (
        <Loader2 className="w-5 h-5 animate-spin text-primary mx-auto" />
      ) : (
        <>
          <select value={provider} onChange={(e) => setProvider(e.target.value as Provider)} className={inp}>
            {PROVIDERS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
          </select>

          <input value={model} onChange={(e) => setModel(e.target.value)} placeholder="اسم الموديل" className={inp} />

          {provider !== "lovable" && (
            <input
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              dir="ltr"
              placeholder={q.data?.hasKey ? "مفتاح محفوظ — اكتب مفتاحاً جديداً لتغييره" : "ضع مفتاح الـ API"}
              className={`${inp} text-left`}
            />
          )}

          <div className="grid grid-cols-2 gap-2">
            <button onClick={save} disabled={busy} className="py-2.5 rounded-xl bg-primary text-primary-foreground font-extrabold text-xs flex items-center justify-center gap-1">
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} حفظ
            </button>
            <button onClick={clearKey} disabled={busy} className="py-2.5 rounded-xl border-2 border-border font-extrabold text-xs">
              حذف المفتاح الخاص
            </button>
          </div>
          <div className="text-[10px] font-bold text-muted-foreground">
            الحالي: {PROVIDERS.find((p) => p.id === q.data?.provider)?.label} — {q.data?.model}
            {q.data?.hasKey ? " — مفتاح خاص محفوظ ✅" : ""}
          </div>
        </>
      )}
    </div>
  );
}
