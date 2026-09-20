import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { BrandMascot } from "@/components/BrandMascot";
import { NilexLogo } from "@/components/NilexLogo";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import cloud from "@/assets/cloud.png";

export const Route = createFileRoute("/signin")({
  head: () => ({
    meta: [
      { title: "تسجيل الدخول — nilex" },
      { name: "description", content: "ادخل على حسابك في nilex وكمّل مسار تعلّم الذكاء الاصطناعي من حيث توقفت." },
      { property: "og:title", content: "تسجيل الدخول — nilex" },
      { property: "og:description", content: "كمّل دروسك ونقاطك وشعلتك اليومية في nilex." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SignInPage,
});

const inp = "w-full px-4 py-3 rounded-xl border-2 border-input bg-background focus:border-primary outline-none font-bold text-left";

function SignInPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/", replace: true });
    });
  }, [navigate]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) throw error;
      toast.success("أهلاً بعودتك!");
      navigate({ to: "/", replace: true });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "بيانات الدخول غير صحيحة");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div dir="rtl" className="relative min-h-screen bg-background font-display overflow-hidden">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 bg-gradient-to-b from-primary/15 via-background to-background" />
        <img src={cloud} alt="" className="absolute top-12 left-[-30px] w-36 opacity-60 animate-bob" />
        <img src={cloud} alt="" className="absolute bottom-20 right-[-20px] w-28 opacity-40 animate-bob" />
      </div>

      <div className="relative mx-auto max-w-md px-4 py-6">
        <div className="flex items-center justify-between">
          <Link to="/auth" className="text-xs font-extrabold text-primary">رجوع</Link>
          <NilexLogo className="h-7" />
        </div>

        <div className="mt-8 flex items-start gap-3">
          <BrandMascot slot="mascot_landing" size={80} className="w-20 h-20 shrink-0 object-contain" />
          <div className="rounded-2xl rounded-tr-sm bg-card border-2 border-border px-3 py-2 text-[13px] font-bold leading-6">
            وحشتني! ادخل بحسابك ونكمّل من آخر درس وقفت عنده 💙
          </div>
        </div>

        <form onSubmit={submit} className="mt-6 bg-card border-2 border-border rounded-3xl p-5 shadow-lg space-y-4">
          <div>
            <label className="text-xs font-extrabold text-muted-foreground block mb-1.5">البريد الإلكتروني</label>
            <input type="email" required dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className={inp} />
          </div>
          <div>
            <label className="text-xs font-extrabold text-muted-foreground block mb-1.5">كلمة المرور</label>
            <input type="password" required minLength={6} dir="ltr" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" className={inp} />
          </div>
          <button type="submit" disabled={loading} className="btn-3d w-full active:btn-3d-active disabled:opacity-60">
            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : "دخول"}
          </button>
        </form>

        <p className="mt-4 text-center text-xs font-bold text-muted-foreground">
          لسه معندكش حساب؟ <Link to="/signup" className="text-primary font-extrabold">أنشئ حسابك</Link>
        </p>
      </div>
    </div>
  );
}
