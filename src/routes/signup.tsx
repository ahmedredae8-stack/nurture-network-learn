import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { BrandMascot } from "@/components/BrandMascot";
import { NilexLogo } from "@/components/NilexLogo";
import { toast } from "sonner";
import { ArrowLeft, ArrowRight, Check, Loader2, School as SchoolIcon, Search } from "lucide-react";
import cloud from "@/assets/cloud.png";

export const Route = createFileRoute("/signup")({
  head: () => ({
    meta: [
      { title: "إنشاء حساب — nilex" },
      { name: "description", content: "سجّل في nilex بخطوات بسيطة: اسمك، محافظتك، مدرستك، ثم بريدك وكلمة المرور." },
      { property: "og:title", content: "إنشاء حساب — nilex" },
      { property: "og:description", content: "خطوات سريعة ونيلو يمشي معك خطوة بخطوة." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SignUpPage,
});

type Row = { id: string; name: string };

const inp = "w-full px-4 py-3 rounded-xl border-2 border-input bg-background focus:border-primary outline-none font-bold";

const LINES = [
  "أهلاً! أنا نيلو 🐦 قوللي اسمك الثلاثي الأول.",
  "جميل! أنت من أي محافظة؟",
  "تمام… واختر المركز أو الإدارة التعليمية.",
  "دوّر على مدرستك، ولو مش موجودة اكتب اسمها وأنا أضيفها.",
  "آخر خطوة! بريدك وكلمة المرور وندخل على طول 🚀",
];

function SignUpPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);

  const [firstName, setFirstName] = useState("");
  const [fatherName, setFatherName] = useState("");
  const [grandName, setGrandName] = useState("");
  const [govId, setGovId] = useState("");
  const [distId, setDistId] = useState("");
  const [school, setSchool] = useState<Row | null>(null);
  const [term, setTerm] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/", replace: true });
    });
  }, [navigate]);

  const govs = useQuery({
    queryKey: ["governorates"],
    staleTime: 600_000,
    queryFn: async () => {
      const { data, error } = await supabase.from("governorates").select("id,name").order("name");
      if (error) throw error;
      return (data ?? []) as Row[];
    },
  });

  const dists = useQuery({
    queryKey: ["districts", govId],
    enabled: !!govId,
    staleTime: 600_000,
    queryFn: async () => {
      const { data, error } = await supabase.from("districts").select("id,name").eq("governorate_id", govId).order("name");
      if (error) throw error;
      return (data ?? []) as Row[];
    },
  });

  const schools = useQuery({
    queryKey: ["schools", distId, term],
    enabled: !!distId,
    queryFn: async () => {
      let q = supabase.from("schools").select("id,name").eq("district_id", distId).order("name").limit(40);
      if (term.trim().length >= 2) q = q.ilike("name", `%${term.trim()}%`);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as Row[];
    },
  });

  const canNext = useMemo(() => {
    if (step === 0) return firstName.trim().length >= 2 && fatherName.trim().length >= 2 && grandName.trim().length >= 2;
    if (step === 1) return !!govId;
    if (step === 2) return !!distId;
    if (step === 3) return !!school;
    return email.trim().length > 4 && password.length >= 6;
  }, [step, firstName, fatherName, grandName, govId, distId, school, email, password]);

  async function addSchool() {
    const name = term.trim();
    if (name.length < 3 || !distId) return toast.error("اكتب اسم المدرسة كامل");
    const { data, error } = await supabase.from("schools").insert({ district_id: distId, name }).select("id,name").maybeSingle();
    if (error) {
      const { data: existing } = await supabase.from("schools").select("id,name").eq("district_id", distId).ilike("name", name).maybeSingle();
      if (existing) {
        setSchool(existing as Row);
        return;
      }
      return toast.error("تعذّر إضافة المدرسة");
    }
    if (data) setSchool(data as Row);
    void schools.refetch();
  }

  async function finish() {
    if (saving) return;
    setSaving(true);
    try {
      const display = `${firstName.trim()} ${fatherName.trim()}`.trim();
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: { emailRedirectTo: window.location.origin, data: { display_name: display } },
      });
      if (error) throw error;
      const uid = data.user?.id;
      if (uid) {
        await supabase
          .from("profiles")
          .update({
            first_name: firstName.trim(),
            father_name: fatherName.trim(),
            grandfather_name: grandName.trim(),
            display_name: display,
            governorate_id: govId,
            district_id: distId,
            school_id: school?.id ?? null,
            school_name: school?.name ?? null,
          })
          .eq("id", uid);
      }
      toast.success("تم إنشاء حسابك! 🎉");
      navigate({ to: "/", replace: true });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "حدث خطأ");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div dir="rtl" className="relative min-h-screen bg-background font-display overflow-hidden">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 bg-gradient-to-b from-primary/15 via-background to-background" />
        <img src={cloud} alt="" className="absolute top-10 right-[-30px] w-40 opacity-60 animate-bob" />
        <img src={cloud} alt="" className="absolute top-40 left-[-20px] w-28 opacity-40 animate-bob" />
        <img src={cloud} alt="" className="absolute bottom-24 right-8 w-24 opacity-30 animate-bob" />
      </div>

      <div className="relative mx-auto max-w-md px-4 py-6">
        <div className="flex items-center justify-between">
          <Link to="/auth" className="text-xs font-extrabold text-primary">رجوع</Link>
          <NilexLogo className="h-7" />
        </div>

        <div className="mt-6 flex items-start gap-3">
          <BrandMascot slot="mascot_landing" size={80} className="w-20 h-20 shrink-0 object-contain" />
          <div className="rounded-2xl rounded-tr-sm bg-card border-2 border-border px-3 py-2 text-[13px] font-bold leading-6">
            {LINES[step]}
          </div>
        </div>

        <div className="mt-5 flex gap-1.5">
          {LINES.map((_, i) => (
            <div key={i} className={`h-2 flex-1 rounded-full ${i <= step ? "bg-primary" : "bg-secondary"}`} />
          ))}
        </div>

        <div className="mt-5 bg-card border-2 border-border rounded-3xl p-5 shadow-lg space-y-3">
          {step === 0 && (
            <>
              <Field label="الاسم الأول"><input value={firstName} onChange={(e) => setFirstName(e.target.value)} maxLength={30} className={inp} placeholder="أحمد" /></Field>
              <Field label="اسم الأب"><input value={fatherName} onChange={(e) => setFatherName(e.target.value)} maxLength={30} className={inp} placeholder="محمد" /></Field>
              <Field label="اسم الجد"><input value={grandName} onChange={(e) => setGrandName(e.target.value)} maxLength={30} className={inp} placeholder="علي" /></Field>
            </>
          )}

          {step === 1 && (
            <Field label="المحافظة">
              <select value={govId} onChange={(e) => { setGovId(e.target.value); setDistId(""); setSchool(null); }} className={inp}>
                <option value="">اختر المحافظة</option>
                {(govs.data ?? []).map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
              </select>
            </Field>
          )}

          {step === 2 && (
            <Field label="المركز / الإدارة التعليمية">
              <select value={distId} onChange={(e) => { setDistId(e.target.value); setSchool(null); }} className={inp}>
                <option value="">اختر المركز</option>
                {(dists.data ?? []).map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </Field>
          )}

          {step === 3 && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 border-2 border-input rounded-xl px-3">
                <Search className="w-4 h-4 text-muted-foreground" />
                <input value={term} onChange={(e) => setTerm(e.target.value)} placeholder="ابحث باسم المدرسة…" className="flex-1 py-3 bg-transparent outline-none font-bold" />
              </div>
              <div className="max-h-56 overflow-y-auto space-y-2">
                {schools.isLoading && <Loader2 className="w-5 h-5 animate-spin text-primary mx-auto" />}
                {(schools.data ?? []).map((s) => (
                  <button key={s.id} onClick={() => setSchool(s)} className={`w-full text-right flex items-center gap-2 rounded-xl border-2 p-3 font-bold text-sm ${school?.id === s.id ? "border-primary bg-primary/10" : "border-input"}`}>
                    <SchoolIcon className="w-4 h-4 text-primary" />
                    <span className="flex-1">{s.name}</span>
                    {school?.id === s.id && <Check className="w-4 h-4 text-primary" />}
                  </button>
                ))}
                {!schools.isLoading && (schools.data ?? []).length === 0 && (
                  <p className="text-xs font-bold text-muted-foreground text-center py-3">مفيش نتائج — اكتب اسم مدرستك وأضفها.</p>
                )}
              </div>
              {term.trim().length >= 3 && !(schools.data ?? []).some((s) => s.name.trim() === term.trim()) && (
                <button onClick={addSchool} className="w-full py-3 rounded-xl border-2 border-primary text-primary font-extrabold text-sm">
                  أضف «{term.trim()}»
                </button>
              )}
              {school && <div className="text-xs font-extrabold text-primary">مدرستك: {school.name}</div>}
            </div>
          )}

          {step === 4 && (
            <>
              <Field label="البريد الإلكتروني"><input type="email" dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} className={`${inp} text-left`} placeholder="you@example.com" /></Field>
              <Field label="كلمة المرور"><input type="password" dir="ltr" minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} className={`${inp} text-left`} placeholder="••••••••" /></Field>
              <p className="text-[11px] font-bold text-muted-foreground">مش محتاج تأكيد بريد — هتدخل فوراً.</p>
            </>
          )}

          <div className="flex items-center gap-2 pt-2">
            {step > 0 && (
              <button onClick={() => setStep((s) => s - 1)} className="px-4 py-3 rounded-xl border-2 border-border font-extrabold text-sm flex items-center gap-1">
                <ArrowRight className="w-4 h-4" /> السابق
              </button>
            )}
            <button
              onClick={() => (step === 4 ? finish() : setStep((s) => s + 1))}
              disabled={!canNext || saving}
              className="btn-3d flex-1 active:btn-3d-active disabled:opacity-50 flex items-center justify-center gap-1"
            >
              {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : step === 4 ? "إنشاء الحساب" : <>التالي <ArrowLeft className="w-4 h-4" /></>}
            </button>
          </div>
        </div>

        <p className="mt-4 text-center text-xs font-bold text-muted-foreground">
          عندك حساب؟ <Link to="/signin" className="text-primary font-extrabold">تسجيل الدخول</Link>
        </p>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="text-xs font-extrabold text-muted-foreground block mb-1.5">{label}</label>
      {children}
    </div>
  );
}
