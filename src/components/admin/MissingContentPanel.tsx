import { useQuery } from "@tanstack/react-query";
import { Download, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { exportCourseContent } from "@/lib/content-porter.functions";

type Row = { courseId: string; title: string; units: { number: number; name: string; lessons: number; thin: number }[] };

const MIN_STEPS = 15;

export function MissingContentPanel() {
  const q = useQuery({ queryKey: ["missing-content"], queryFn: async (): Promise<Row[]> => {
    const [c, u, l] = await Promise.all([
      supabase.from("courses").select("id,title").order("order_index"),
      supabase.from("units").select("course_id,number,name").order("number"),
      supabase.from("lessons").select("id,course_id,unit"),
    ]);
    const ids = (l.data ?? []).map((x) => x.id);
    const counts = new Map<string, number>();
    for (let i = 0; i < ids.length; i += 200) {
      const { data } = await supabase.from("lesson_steps").select("lesson_id").in("lesson_id", ids.slice(i, i + 200));
      for (const s of data ?? []) counts.set(s.lesson_id, (counts.get(s.lesson_id) ?? 0) + 1);
    }
    return (c.data ?? []).map((course) => ({
      courseId: course.id, title: course.title,
      units: (u.data ?? []).filter((x) => x.course_id === course.id).map((unit) => {
        const ls = (l.data ?? []).filter((x) => x.course_id === course.id && x.unit === unit.number);
        return { number: unit.number, name: unit.name, lessons: ls.length, thin: ls.filter((x) => (counts.get(x.id) ?? 0) < MIN_STEPS).length };
      }).filter((x) => x.lessons === 0 || x.thin > 0),
    }));
  }});

  async function exp(courseId: string, unitNumber?: number) {
    try {
      const data = await exportCourseContent({ data: { courseId, unitNumber } });
      const file = { ...(data as object), kodo_instructions: `أكمل الوحدات/الدروس الناقصة: كل درس ${MIN_STEPS}-20 رسالة بنفس الشخصيات والتسلسل، معلومة جديدة في كل درس، أسئلة وطلبات صور SVG مفيدة. لا تغيّر المعرفات الموجودة. ثم استورد الملف من تبويب استيراد/تصدير.` };
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([JSON.stringify(file, null, 2)], { type: "application/json" }));
      a.download = `kodo-missing-${unitNumber ? `unit-${unitNumber}` : "course"}.json`;
      a.click();
    } catch (e) { toast.error(e instanceof Error ? e.message : "فشل التصدير"); }
  }

  if (q.isLoading) return <Loader2 className="mx-auto h-6 w-6 animate-spin text-primary" />;
  return <div className="space-y-3">
    <p className="text-xs font-bold text-muted-foreground">وحدات بلا دروس، أو دروس أقل من {MIN_STEPS} رسالة. صدّرها لـ Claude ثم أعدها من تبويب «استيراد/تصدير».</p>
    {(q.data ?? []).map((c) => <div key={c.courseId} className="rounded-2xl border-2 border-border bg-card p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="font-extrabold">{c.title} <span className="text-xs text-muted-foreground">({c.units.length} وحدة ناقصة)</span></div>
        <button onClick={() => void exp(c.courseId)} className="inline-flex items-center gap-1 rounded-xl bg-primary px-3 py-1.5 text-xs font-extrabold text-primary-foreground"><Download className="h-4 w-4" />الكورس</button>
      </div>
      <div className="mt-2 space-y-1">{c.units.map((u) => <div key={u.number} className="flex items-center justify-between rounded-xl bg-secondary px-3 py-1.5 text-xs font-bold">
        <span>الوحدة {u.number} · {u.name} — {u.lessons === 0 ? "بلا دروس" : `${u.thin} من ${u.lessons} دروس ناقصة`}</span>
        <button onClick={() => void exp(c.courseId, u.number)} className="text-primary font-extrabold">تصدير</button>
      </div>)}</div>
    </div>)}
  </div>;
}
