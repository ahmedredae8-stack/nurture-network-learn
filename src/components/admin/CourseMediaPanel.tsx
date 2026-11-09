import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Download, Film, Image as ImageIcon, Loader2, Trash2, Upload } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { uploadFile } from "@/lib/upload";
import { toast } from "sonner";

type Course = { id: string; title: string };
type Lesson = { id: string; course_id: string | null; title: string; unit: number };
type MediaStep = { id: string; lesson_id: string; kind: string; content: string | null; admin_note: string | null; media_url: string | null; order_index: number };

export function CourseMediaPanel() {
  const qc = useQueryClient();
  const [courseId, setCourseId] = useState("");
  const [filter, setFilter] = useState<"missing" | "done" | "all">("missing");
  const [busy, setBusy] = useState<string | null>(null);
  const [unit, setUnit] = useState("");
  const [includeDone, setIncludeDone] = useState(false);
  const courses = useQuery({ queryKey: ["media-courses"], queryFn: async () => {
    const { data, error } = await supabase.from("courses").select("id,title").order("order_index");
    if (error) throw error;
    return (data ?? []) as Course[];
  }});
  const lessons = useQuery({ queryKey: ["media-lessons", courseId], enabled: !!courseId, queryFn: async () => {
    const { data, error } = await supabase.from("lessons").select("id,course_id,title,unit").eq("course_id", courseId).order("unit").order("order_index");
    if (error) throw error;
    return (data ?? []) as Lesson[];
  }});
  const lessonIds = useMemo(() => (lessons.data ?? []).map((lesson) => lesson.id), [lessons.data]);
  const steps = useQuery({ queryKey: ["media-steps", courseId, lessonIds.join(",")], enabled: lessonIds.length > 0, queryFn: async () => {
    const { data, error } = await supabase.from("lesson_steps").select("id,lesson_id,kind,content,admin_note,media_url,order_index").in("lesson_id", lessonIds).or("kind.in.(image,video),admin_note.not.is.null").order("order_index");
    if (error) throw error;
    return (data ?? []) as MediaStep[];
  }});
  const lessonMap = useMemo(() => new Map((lessons.data ?? []).map((lesson) => [lesson.id, lesson])), [lessons.data]);
  const visible = (steps.data ?? []).filter((step) => filter === "all" || (filter === "done" ? !!step.media_url : !step.media_url));

  async function upload(step: MediaStep, file: File) {
    setBusy(step.id);
    try {
      const uploaded = await uploadFile("lesson-media", file, `step-${step.id}-`, 50 * 1024 * 1024);
      const kind = file.type.startsWith("video/") ? "video" : "image";
      const { error } = await supabase.from("lesson_steps").update({ media_url: uploaded.url, kind } as never).eq("id", step.id);
      if (error) throw error;
      toast.success("أُضيفت الوسيلة إلى الدرس مباشرة");
      await qc.invalidateQueries({ queryKey: ["media-steps"] });
      await qc.invalidateQueries({ queryKey: ["lesson-steps", step.lesson_id] });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "فشل الرفع");
    } finally { setBusy(null); }
  }

  async function clear(step: MediaStep) {
    const { error } = await supabase.from("lesson_steps").update({ media_url: null } as never).eq("id", step.id);
    if (error) return toast.error(error.message);
    await qc.invalidateQueries({ queryKey: ["media-steps"] });
  }

  async function purgeNonSvg() {
    const targets = (steps.data ?? []).filter((s) => s.media_url && !/\.svg(\?|$)/i.test(s.media_url) && !s.media_url.startsWith("data:image/svg"));
    if (!targets.length) return toast.info("لا توجد صور غير SVG في هذا الكورس");
    if (!confirm(`حذف ${targets.length} صورة غير SVG وترك أماكنها فارغة؟`)) return;
    setBusy("purge");
    const { error } = await supabase.from("lesson_steps").update({ media_url: null } as never).in("id", targets.map((t) => t.id));
    setBusy(null);
    if (error) return toast.error(error.message);
    toast.success(`أُفرغت ${targets.length} صورة — جاهزة لاستقبال SVG`);
    await qc.invalidateQueries({ queryKey: ["media-steps"] });
  }

  const units = Array.from(new Set((lessons.data ?? []).map((l) => l.unit))).sort((a, b) => a - b);

  function exportTasks() {
    const course = courses.data?.find((c) => c.id === courseId);
    const tasks = (steps.data ?? [])
      .filter((s) => (includeDone || !s.media_url) && (unit === "" || lessonMap.get(s.lesson_id)?.unit === Number(unit)))
      .map((s) => {
        const l = lessonMap.get(s.lesson_id);
        return { step_id: s.id, unit: l?.unit, lesson: l?.title, kind: s.kind, description: s.admin_note || s.content || "", current_svg: s.media_url && /\.svg(\?|$)/i.test(s.media_url) ? s.media_url : "", new_description: "", output_svg: "" };
      });
    if (!tasks.length) return toast.info("لا توجد مهام ناقصة لهذا الاختيار");
    const file = {
      kodo_media_tasks: 1,
      course: course?.title,
      instructions: "لكل عنصر في tasks: إن كان description ضعيفًا أو غير مفيد للطالب فاكتب في new_description وصفًا تعليميًا يشرح فكرة الدرس (مخطط، خطوات، مقارنة، مثال من الحياة). ثم اكتب كود SVG كامل (يبدأ بـ <svg) يوضّح description بأسلوب تعليمي مبهج ملوّن للطلاب، بالعربية إن احتوى نصًا، viewBox مناسب وبدون صور خارجية. ضعه في output_svg. لا تغيّر step_id. أعد الملف JSON كاملاً.",
      tasks,
    };
    const blob = new Blob([JSON.stringify(file, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `kodo-media-${unit ? `unit-${unit}` : "course"}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  async function importTasks(file: File) {
    setBusy("import");
    try {
      const json = JSON.parse(await file.text()) as { tasks?: { step_id?: string; output_svg?: string; output_url?: string; new_description?: string }[] };
      const known = new Map((steps.data ?? []).map((s) => [s.id, s]));
      let ok = 0, skipped = 0;
      for (const t of json.tasks ?? []) {
        const step = t.step_id ? known.get(t.step_id) : undefined;
        const svg = t.output_svg?.trim();
        if (step && t.new_description?.trim()) await supabase.from("lesson_steps").update({ admin_note: t.new_description.trim() } as never).eq("id", step.id);
        if (!step || (!svg?.startsWith("<svg") && !t.output_url)) { skipped++; continue; }
        let url = t.output_url ?? "";
        if (svg?.startsWith("<svg")) {
          const up = await uploadFile("lesson-media", new File([svg], `step-${step.id}.svg`, { type: "image/svg+xml" }), `step-${step.id}-`);
          url = up.url;
        }
        const { error } = await supabase.from("lesson_steps").update({ media_url: url, kind: step.kind === "video" ? "video" : "image" } as never).eq("id", step.id);
        if (error) { skipped++; continue; }
        ok++;
      }
      toast.success(`أُضيفت ${ok} وسيلة للدروس${skipped ? ` · تخطّي ${skipped}` : ""}`);
      await qc.invalidateQueries({ queryKey: ["media-steps"] });
      await qc.invalidateQueries({ queryKey: ["lesson-steps"] });
    } catch (e) {
      toast.error(e instanceof Error ? `ملف غير صالح: ${e.message}` : "ملف غير صالح");
    } finally { setBusy(null); }
  }

  return <div className="space-y-4">
    <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
      <select value={courseId} onChange={(event) => { setCourseId(event.target.value); setUnit(""); }} className="rounded-xl border-2 border-input bg-card px-3 py-2 font-bold">
        <option value="">اختر الكورس</option>{courses.data?.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}
      </select>
      <div className="grid grid-cols-3 rounded-xl bg-secondary p-1 text-xs font-extrabold">
        {(["missing", "done", "all"] as const).map((value) => <button key={value} onClick={() => setFilter(value)} className={`rounded-lg px-3 py-2 ${filter === value ? "bg-card text-primary shadow-sm" : "text-muted-foreground"}`}>{value === "missing" ? "ناقص" : value === "done" ? "مكتمل" : "الكل"}</button>)}
      </div>
    </div>
    {courseId && <div className="rounded-2xl border-2 border-primary/30 bg-primary/5 p-3 space-y-2">
      <div className="text-sm font-extrabold">التعاون مع Claude</div>
      <p className="text-[11px] font-bold leading-5 text-muted-foreground">١) صدّر مهام الوحدة ٢) أعطِ الملف لـ Claude ليرسم الصور SVG ٣) ارفع الملف العائد فتُضاف الصور لدروسها تلقائيًا.</p>
      <div className="flex flex-wrap items-center gap-2">
        <select value={unit} onChange={(e) => setUnit(e.target.value)} className="rounded-xl border-2 border-input bg-card px-2 py-1.5 text-xs font-bold">
          <option value="">كل الوحدات</option>{units.map((u) => <option key={u} value={u}>الوحدة {u}</option>)}
        </select>
        <button onClick={exportTasks} className="inline-flex items-center gap-1 rounded-xl bg-primary px-3 py-1.5 text-xs font-extrabold text-primary-foreground"><Download className="h-4 w-4" /> تصدير المهام</button>
        <label className="inline-flex items-center gap-1 text-xs font-bold"><input type="checkbox" checked={includeDone} onChange={(e) => setIncludeDone(e.target.checked)} /> تضمين الصور الموجودة لتعديلها</label>
        <button onClick={() => void purgeNonSvg()} disabled={busy === "purge"} className="inline-flex items-center gap-1 rounded-xl border-2 border-destructive px-3 py-1.5 text-xs font-extrabold text-destructive"><Trash2 className="h-4 w-4" /> حذف كل الصور غير SVG</button>
        <label className="inline-flex cursor-pointer items-center gap-1 rounded-xl border-2 border-primary px-3 py-1.5 text-xs font-extrabold text-primary">
          {busy === "import" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />} استيراد ملف Claude
          <input type="file" accept="application/json,.json" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void importTasks(f); e.target.value = ""; }} />
        </label>
      </div>
    </div>}
    {!courseId && <p className="py-10 text-center text-sm font-bold text-muted-foreground">اختر كورسًا لرؤية طلبات الصور والفيديو.</p>}
    {(lessons.isLoading || steps.isLoading) && courseId && <Loader2 className="mx-auto h-6 w-6 animate-spin text-primary" />}
    {courseId && !steps.isLoading && visible.length === 0 && <p className="py-10 text-center text-sm font-bold text-muted-foreground">لا توجد عناصر في هذه الحالة.</p>}
    <div className="space-y-2">{visible.map((step) => {
      const lesson = lessonMap.get(step.lesson_id);
      const isVideo = step.kind === "video";
      return <div key={step.id} className="rounded-2xl border-2 border-border bg-card p-3">
        <div className="flex items-start gap-3">
          <div className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${step.media_url ? "bg-primary/10 text-primary" : "bg-streak/10 text-streak"}`}>{step.media_url ? <CheckCircle2 className="h-5 w-5" /> : isVideo ? <Film className="h-5 w-5" /> : <ImageIcon className="h-5 w-5" />}</div>
          <div className="min-w-0 flex-1"><div className="text-xs font-extrabold">الوحدة {lesson?.unit ?? "—"} · {lesson?.title ?? "درس"}</div><p className="mt-1 text-[11px] font-bold leading-5 text-muted-foreground">{step.admin_note || step.content || (isVideo ? "فيديو مطلوب" : "صورة مطلوبة")}</p></div>
        </div>
        {step.media_url && <div className="mt-2 overflow-hidden rounded-xl bg-secondary">{isVideo ? <video src={step.media_url} controls className="max-h-44 w-full" /> : <img src={step.media_url} alt="وسيلة الدرس" className="max-h-44 w-full object-contain" />}</div>}
        <div className="mt-2 flex items-center gap-3">
          <label className="inline-flex cursor-pointer items-center gap-1 text-xs font-extrabold text-primary">{busy === step.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}{step.media_url ? "استبدال" : "رفع الآن"}<input type="file" accept="image/*,image/svg+xml,video/*" className="hidden" onChange={(event) => { const file = event.target.files?.[0]; if (file) void upload(step, file); }} /></label>
          {step.media_url && <button onClick={() => void clear(step)} className="inline-flex items-center gap-1 text-xs font-extrabold text-heart"><Trash2 className="h-4 w-4" /> إزالة</button>}
        </div>
      </div>;
    })}</div>
  </div>;
}
