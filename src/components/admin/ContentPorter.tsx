import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Download, Upload, History, Loader2, Undo2, Copy, FileJson } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import {
  exportCourseContent,
  importCourseContent,
  listContentBackups,
  restoreContentBackup,
} from "@/lib/content-porter.functions";

const inp = "w-full px-3 py-2 rounded-xl border-2 border-input bg-background font-bold text-sm";

type Preview = { lessonsUpdated: number; lessonsCreated: number; steps: number; units: number };

/**
 * Admin tool: download a course or a unit as an editable JSON file, hand it to
 * an AI to extend or rewrite, import it back, and undo any import afterwards.
 */
export function ContentPorter() {
  const doExport = useServerFn(exportCourseContent);
  const doImport = useServerFn(importCourseContent);
  const doList = useServerFn(listContentBackups);
  const doRestore = useServerFn(restoreContentBackup);

  const [courseId, setCourseId] = useState("");
  const [unit, setUnit] = useState<string>("");
  const [json, setJson] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [preview, setPreview] = useState<Preview | null>(null);

  const coursesQ = useQuery({
    queryKey: ["admin-courses"],
    queryFn: async () => {
      const { data, error } = await supabase.from("courses").select("id,title,emoji").order("order_index");
      if (error) throw error;
      return data ?? [];
    },
  });

  const unitsQ = useQuery({
    queryKey: ["porter-units", courseId],
    enabled: !!courseId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("units")
        .select("number,name")
        .eq("course_id", courseId)
        .order("number");
      if (error) throw error;
      return data ?? [];
    },
  });

  const backupsQ = useQuery({
    queryKey: ["content-backups", courseId],
    queryFn: () => doList({ data: { courseId: courseId || null } }),
  });

  const unitNumber = unit === "" ? null : Number(unit);

  async function runExport(download: boolean) {
    if (!courseId) return toast.error("اختر الكورس");
    setBusy("export");
    try {
      const bundle = await doExport({ data: { courseId, unitNumber } });
      const text = JSON.stringify(bundle, null, 2);
      setJson(text);
      if (download) {
        const blob = new Blob([text], { type: "application/json" });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = `nilex-${bundle.course.slug ?? "course"}${unitNumber != null ? `-unit${unitNumber}` : ""}.json`;
        a.click();
        URL.revokeObjectURL(a.href);
        toast.success("تم تنزيل الملف");
      } else {
        await navigator.clipboard.writeText(text);
        toast.success("تم نسخ المحتوى");
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "فشل التصدير");
    } finally {
      setBusy(null);
    }
  }

  async function pickFile(file: File) {
    setJson(await file.text());
    setPreview(null);
    toast.success("تم تحميل الملف — راجع ثم استورد");
  }

  async function runImport(dryRun: boolean) {
    if (!courseId) return toast.error("اختر الكورس");
    if (json.trim().length < 5) return toast.error("ضع محتوى الملف أولًا");
    setBusy(dryRun ? "check" : "import");
    try {
      const res = await doImport({ data: { courseId, json, unitNumber, dryRun } });
      if (dryRun) {
        setPreview(("preview" in res ? res.preview : null) as Preview);
        toast.success("الملف سليم — راجع الملخّص بالأسفل");
      } else {
        const a = ("applied" in res ? res.applied : null) as Preview | null;
        toast.success(`تم الاستيراد: ${a?.lessonsCreated ?? 0} درس جديد و${a?.lessonsUpdated ?? 0} محدّث`);
        setPreview(null);
        backupsQ.refetch();
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "فشل الاستيراد");
    } finally {
      setBusy(null);
    }
  }

  async function undo(id: string, label: string) {
    if (!window.confirm(`التراجع عن «${label}» وإرجاع المحتوى كما كان؟`)) return;
    setBusy(id);
    try {
      const r = await doRestore({ data: { backupId: id } });
      toast.success(`تم التراجع: ${r.lessons} درس و${r.steps} رسالة`);
      backupsQ.refetch();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "فشل التراجع");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="bg-card border-2 border-border rounded-2xl p-4 space-y-3">
        <div className="font-extrabold text-sm flex items-center gap-2">
          <FileJson className="w-4 h-4 text-primary" /> تصدير واستيراد المحتوى
        </div>
        <select value={courseId} onChange={(e) => { setCourseId(e.target.value); setUnit(""); }} className={inp}>
          <option value="">اختر الكورس…</option>
          {coursesQ.data?.map((c) => (
            <option key={c.id} value={c.id}>{c.emoji} {c.title}</option>
          ))}
        </select>
        <select value={unit} onChange={(e) => setUnit(e.target.value)} className={inp} disabled={!courseId}>
          <option value="">الكورس كامل</option>
          {unitsQ.data?.map((u) => (
            <option key={u.number} value={String(u.number)}>وحدة {u.number} — {u.name}</option>
          ))}
        </select>

        <div className="grid grid-cols-2 gap-2">
          <button onClick={() => runExport(true)} disabled={busy === "export"} className="btn-3d active:btn-3d-active disabled:opacity-60">
            {busy === "export" ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Download className="w-4 h-4" /> تنزيل ملف</>}
          </button>
          <button onClick={() => runExport(false)} className="rounded-xl border-2 border-primary/40 bg-primary/10 py-2 text-xs font-extrabold text-primary flex items-center justify-center gap-1">
            <Copy className="w-4 h-4" /> نسخ المحتوى
          </button>
        </div>
      </div>

      <div className="bg-card border-2 border-border rounded-2xl p-4 space-y-3">
        <div className="font-extrabold text-sm">استيراد ملف معدّل</div>
        <label className="flex items-center justify-center gap-2 py-3 rounded-xl border-2 border-dashed border-input text-xs font-extrabold text-muted-foreground cursor-pointer">
          <Upload className="w-4 h-4" /> اختر ملف JSON
          <input type="file" accept=".json,application/json" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) pickFile(f); }} />
        </label>
        <textarea
          value={json}
          onChange={(e) => { setJson(e.target.value); setPreview(null); }}
          rows={8}
          dir="ltr"
          placeholder='{ "units": [ ... ] }'
          className={`${inp} resize-none font-mono text-[11px]`}
        />
        {preview && (
          <div className="rounded-xl bg-secondary/60 p-3 text-[11px] font-extrabold space-y-1">
            <div>وحدات: {preview.units}</div>
            <div>دروس جديدة: {preview.lessonsCreated}</div>
            <div>دروس سيتم تحديثها: {preview.lessonsUpdated}</div>
            <div>رسائل وأسئلة: {preview.steps}</div>
          </div>
        )}
        <div className="grid grid-cols-2 gap-2">
          <button onClick={() => runImport(true)} disabled={!!busy} className="rounded-xl border-2 border-input py-2 text-xs font-extrabold disabled:opacity-60">
            {busy === "check" ? "جارٍ الفحص…" : "فحص ومعاينة"}
          </button>
          <button onClick={() => runImport(false)} disabled={!!busy} className="btn-3d active:btn-3d-active disabled:opacity-60">
            {busy === "import" ? <Loader2 className="w-4 h-4 animate-spin" /> : "استيراد الآن"}
          </button>
        </div>
        <p className="text-[10px] text-muted-foreground font-bold">
          تُحفظ نسخة احتياطية تلقائيًا قبل كل استيراد، ويمكنك التراجع عنها من السجل بالأسفل.
        </p>
      </div>

      <div className="bg-card border-2 border-border rounded-2xl p-4 space-y-3">
        <div className="font-extrabold text-sm flex items-center gap-2">
          <History className="w-4 h-4 text-primary" /> سجل الاستيراد والتراجع
        </div>
        {backupsQ.isLoading && <div className="grid place-items-center py-6"><Loader2 className="w-5 h-5 animate-spin text-primary" /></div>}
        {!backupsQ.isLoading && !backupsQ.data?.length && (
          <p className="text-xs text-muted-foreground font-bold">لا توجد عمليات استيراد بعد.</p>
        )}
        <ul className="space-y-2">
          {backupsQ.data?.map((b) => {
            const stats = (b.stats ?? {}) as { lessons?: number; steps?: number };
            return (
              <li key={b.id} className="rounded-xl border-2 border-border p-3 flex items-center gap-2">
                <div className="flex-1 min-w-0">
                  <div className="font-extrabold text-xs truncate">{b.label || "نسخة"}</div>
                  <div className="text-[10px] text-muted-foreground font-bold">
                    {new Date(b.created_at).toLocaleString("ar-EG")} • {stats.lessons ?? 0} درس • {stats.steps ?? 0} رسالة
                    {b.restored_at ? " • تم التراجع" : ""}
                  </div>
                </div>
                <button
                  onClick={() => undo(b.id, b.label || "نسخة")}
                  disabled={busy === b.id}
                  className="flex items-center gap-1 rounded-lg bg-streak/10 text-streak px-2 py-1.5 text-[11px] font-extrabold disabled:opacity-60"
                >
                  {busy === b.id ? <Loader2 className="w-3 h-3 animate-spin" /> : <Undo2 className="w-3 h-3" />} تراجع
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
