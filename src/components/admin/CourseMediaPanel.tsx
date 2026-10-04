import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Film, Image as ImageIcon, Loader2, Trash2, Upload } from "lucide-react";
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

  return <div className="space-y-4">
    <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
      <select value={courseId} onChange={(event) => setCourseId(event.target.value)} className="rounded-xl border-2 border-input bg-card px-3 py-2 font-bold">
        <option value="">اختر الكورس</option>{courses.data?.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}
      </select>
      <div className="grid grid-cols-3 rounded-xl bg-secondary p-1 text-xs font-extrabold">
        {(["missing", "done", "all"] as const).map((value) => <button key={value} onClick={() => setFilter(value)} className={`rounded-lg px-3 py-2 ${filter === value ? "bg-card text-primary shadow-sm" : "text-muted-foreground"}`}>{value === "missing" ? "ناقص" : value === "done" ? "مكتمل" : "الكل"}</button>)}
      </div>
    </div>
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
