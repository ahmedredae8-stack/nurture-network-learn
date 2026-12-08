import { useQuery } from "@tanstack/react-query";
import { Download, Loader2, RefreshCw, CheckCircle2, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { exportCourseContent } from "@/lib/content-porter.functions";

const MIN_STEPS = 5;

type LessonRow = { id: string; title: string; steps: number; status: string };
type UnitRow = { number: number; name: string; total: number; lessons: LessonRow[] };
type CourseRow = { courseId: string; title: string; units: UnitRow[] };
type Result = { courses: CourseRow[]; stats: { total: number; complete: number; thin: number; empty: number } };

export function MissingContentPanel() {
  const q = useQuery({
    queryKey: ["missing-content-per-lesson"],
    queryFn: async (): Promise<Result> => {
      const [c, u, l] = await Promise.all([
        supabase.from("courses").select("id,title").order("order_index"),
        supabase.from("units").select("course_id,number,name").order("number"),
        supabase.from("lessons").select("id,course_id,unit,title,status,order_index").order("order_index"),
      ]);
      if (c.error) throw c.error;
      if (u.error) throw u.error;
      if (l.error) throw l.error;

      const lessons = l.data ?? [];
      const counts = new Map<string, number>();
      const ids = lessons.map((x) => x.id);
      // Supabase returns at most 1000 rows per request, so read each chunk page by page.
      const PAGE = 1000;
      for (let i = 0; i < ids.length; i += 50) {
        const chunk = ids.slice(i, i + 50);
        for (let from = 0; ; from += PAGE) {
          const { data, error } = await supabase
            .from("lesson_steps")
            .select("id,lesson_id")
            .in("lesson_id", chunk)
            .order("id")
            .range(from, from + PAGE - 1);
          if (error) throw error;
          for (const s of data ?? []) counts.set(s.lesson_id, (counts.get(s.lesson_id) ?? 0) + 1);
          if (!data || data.length < PAGE) break;
        }
      }

      const stats = { total: lessons.length, complete: 0, thin: 0, empty: 0 };
      for (const ls of lessons) {
        const n = counts.get(ls.id) ?? 0;
        if (n === 0) stats.empty++;
        else if (n < MIN_STEPS) stats.thin++;
        else stats.complete++;
      }

      const courses = (c.data ?? []).map((course) => {
        const units = (u.data ?? [])
          .filter((x) => x.course_id === course.id)
          .map((unit) => {
            const inUnit = lessons.filter((x) => x.course_id === course.id && x.unit === unit.number);
            const missing = inUnit
              .map((x) => ({ id: x.id, title: x.title, status: x.status, steps: counts.get(x.id) ?? 0 }))
              .filter((x) => x.steps < MIN_STEPS)
              .sort((a, b) => a.steps - b.steps);
            return { number: unit.number, name: unit.name, total: inUnit.length, lessons: missing };
          })
          .filter((x) => x.total === 0 || x.lessons.length > 0);
        return { courseId: course.id, title: course.title, units };
      }).filter((x) => x.units.length > 0);

      return { courses, stats };
    },
  });

  async function exp(courseId: string, unitNumber?: number) {
    try {
      const data = await exportCourseContent({ data: { courseId, unitNumber } });
      const file = {
        ...(data as object),
        kodo_instructions: `أكمل الوحدات/الدروس الناقصة: كل درس ${MIN_STEPS}-20 رسالة بنفس الشخصيات والتسلسل، معلومة جديدة في كل درس، أسئلة وطلبات صور SVG مفيدة. لا تغيّر المعرفات الموجودة. ثم استورد الملف من تبويب استيراد/تصدير.`,
      };
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([JSON.stringify(file, null, 2)], { type: "application/json" }));
      a.download = `kodo-missing-${unitNumber ? `unit-${unitNumber}` : "course"}.json`;
      a.click();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "فشل التصدير");
    }
  }

  if (q.isLoading) return <Loader2 className="mx-auto h-6 w-6 animate-spin text-primary" />;
  if (q.isError) return <p className="text-sm font-bold text-destructive">تعذّر الفحص: {(q.error as Error).message}</p>;

  const { courses, stats } = q.data!;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-bold text-muted-foreground">
          الدرس المكتمل فيه {MIN_STEPS} رسائل أو أكثر. صدّر الناقص لـ Claude ثم أعده من تبويب «استيراد/تصدير».
        </p>
        <button
          onClick={() => void q.refetch()}
          disabled={q.isFetching}
          className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-secondary px-3 py-1.5 text-xs font-extrabold"
        >
          <RefreshCw className={`h-4 w-4 ${q.isFetching ? "animate-spin" : ""}`} />
          إعادة الفحص
        </button>
      </div>

      <div className="grid grid-cols-4 gap-2 text-center text-xs font-extrabold">
        <div className="rounded-xl bg-secondary p-2">الكل<div className="text-lg">{stats.total}</div></div>
        <div className="rounded-xl bg-green-500/15 p-2 text-green-700">مكتمل<div className="text-lg">{stats.complete}</div></div>
        <div className="rounded-xl bg-orange-500/15 p-2 text-orange-700">ناقص<div className="text-lg">{stats.thin}</div></div>
        <div className="rounded-xl bg-red-500/15 p-2 text-red-700">فاضي<div className="text-lg">{stats.empty}</div></div>
      </div>

      {courses.length === 0 && (
        <div className="flex items-center justify-center gap-2 rounded-2xl border-2 border-border bg-card p-6 font-extrabold text-green-700">
          <CheckCircle2 className="h-5 w-5" /> كل الدروس مكتملة
        </div>
      )}

      {courses.map((c) => (
        <div key={c.courseId} className="rounded-2xl border-2 border-border bg-card p-3">
          <div className="flex items-center justify-between gap-2">
            <div className="font-extrabold">
              {c.title} <span className="text-xs text-muted-foreground">({c.units.length} وحدة فيها نقص)</span>
            </div>
            <button
              onClick={() => void exp(c.courseId)}
              className="inline-flex items-center gap-1 rounded-xl bg-primary px-3 py-1.5 text-xs font-extrabold text-primary-foreground"
            >
              <Download className="h-4 w-4" />الكورس
            </button>
          </div>

          <div className="mt-2 space-y-2">
            {c.units.map((u) => (
              <div key={u.number} className="rounded-xl bg-secondary p-2">
                <div className="flex items-center justify-between text-xs font-extrabold">
                  <span>
                    الوحدة {u.number} · {u.name} — {u.total === 0 ? "بلا دروس" : `${u.lessons.length} من ${u.total} دروس ناقصة`}
                  </span>
                  <button onClick={() => void exp(c.courseId, u.number)} className="font-extrabold text-primary">تصدير</button>
                </div>
                {u.lessons.length > 0 && (
                  <ul className="mt-1.5 space-y-1">
                    {u.lessons.map((ls) => (
                      <li key={ls.id} className="flex items-center justify-between rounded-lg bg-card px-2 py-1 text-xs font-bold">
                        <span className="flex items-center gap-1 truncate">
                          <AlertTriangle className={`h-3.5 w-3.5 shrink-0 ${ls.steps === 0 ? "text-red-600" : "text-orange-500"}`} />
                          <span className="truncate">{ls.title}</span>
                          {ls.status !== "published" && <span className="text-[10px] text-muted-foreground">({ls.status})</span>}
                        </span>
                        <span className={`shrink-0 ${ls.steps === 0 ? "text-red-600" : "text-orange-600"}`}>
                          {ls.steps} / {MIN_STEPS} رسائل
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
