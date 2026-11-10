import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useSiteSettings } from "@/lib/siteSettings";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "kodo — ابدأ رحلتك مع كودو" },
      { name: "description", content: "مقدمة تفاعلية مع كودو: اكتب اسمك، أنشئ حسابك أو سجّل دخولك، واختر مجالك لنرتّب لك مسار التعلّم." },
      { property: "og:title", content: "kodo — ابدأ رحلتك مع كودو" },
      { property: "og:description", content: "مقدمة تفاعلية لإنشاء حسابك واختيار مجالك في دقيقة." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: IntroPage,
});

type Req = { __kodoReq: string; type: string; data: Record<string, string> };

function IntroPage() {
  const navigate = useNavigate();
  const frame = useRef<HTMLIFrameElement>(null);
  const { data: settings, isLoading } = useSiteSettings();
  const custom = settings?.intro_html;

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/", replace: true });
    });
  }, [navigate]);

  useEffect(() => {
    async function handle(type: string, d: Record<string, string>): Promise<{ ok: boolean; error?: string }> {
      if (type === "signup") {
        const parts = (d.name ?? "").trim().split(/\s+/).filter(Boolean);
        const display = parts.slice(0, 2).join(" ") || d.email.split("@")[0];
        const { data, error } = await supabase.auth.signUp({
          email: d.email.trim(),
          password: d.password,
          options: { emailRedirectTo: window.location.origin, data: { display_name: display } },
        });
        if (error) return { ok: false, error: arabic(error.message) };
        const uid = data.user?.id;
        if (uid && data.session) {
          await supabase
            .from("profiles")
            .update({
              display_name: display,
              first_name: parts[0] ?? null,
              father_name: parts[1] ?? null,
              grandfather_name: parts.slice(2).join(" ") || null,
              interest: d.interest || null,
            } as never)
            .eq("id", uid);
        }
        if (!data.session) return { ok: false, error: "أكّد بريدك من الرسالة التي وصلتك ثم سجّل الدخول" };
        return { ok: true };
      }
      if (type === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email: d.email.trim(), password: d.password });
        return error ? { ok: false, error: arabic(error.message) } : { ok: true };
      }
      if (type === "reset") {
        const { error } = await supabase.auth.resetPasswordForEmail(d.email.trim(), {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        return error ? { ok: false, error: error.message } : { ok: true };
      }
      if (type === "done") {
        navigate({ to: "/", replace: true });
        return { ok: true };
      }
      return { ok: false, error: "طلب غير معروف" };
    }

    function onMsg(e: MessageEvent) {
      const msg = e.data as Req;
      if (!msg || typeof msg !== "object" || !msg.__kodoReq) return;
      if (e.source !== frame.current?.contentWindow) return;
      handle(msg.type, msg.data ?? {})
        .catch((err) => ({ ok: false, error: err instanceof Error ? err.message : "حدث خطأ" }))
        .then((r) => (e.source as Window).postMessage({ __kodo: msg.__kodoReq, ...r }, "*"));
    }
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, [navigate]);

  return (
    <div className="fixed inset-0 bg-background">
      {!isLoading && (
        <iframe
          ref={frame}
          title="مقدمة kodo"
          className="w-full h-full border-0"
          allow="autoplay"
          {...(custom ? { srcDoc: custom } : { src: "/intro/default.html" })}
        />
      )}
    </div>
  );
}

function arabic(m: string) {
  if (/already registered|already exists/i.test(m)) return "هذا البريد مسجّل بالفعل — سجّل الدخول";
  if (/invalid login credentials/i.test(m)) return "البريد أو كلمة السر غير صحيحة";
  if (/password/i.test(m)) return "كلمة السر ضعيفة، جرّب كلمة أقوى";
  return m;
}
