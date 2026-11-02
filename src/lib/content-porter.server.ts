import { supabaseAdmin } from "@/integrations/supabase/client.server";

/* ------------------------------------------------------------------ */
/* Types                                                              */
/* ------------------------------------------------------------------ */

type StepKind = "text" | "image" | "video" | "question" | "simulation";

/** Anything a lesson step's options JSON may hold (serializable only). */
export type PortJson = string | number | boolean | null | PortJson[] | { [key: string]: PortJson };

export type PortStep = {
  order?: number;
  kind?: StepKind;
  character?: string | null;
  character_id?: string | null;
  mood?: string;
  content?: string | null;
  media_url?: string | null;
  image_note?: string | null;
  admin_note?: string | null;
  options?: PortJson;
};

export type PortLesson = {
  id?: string;
  order_index?: number;
  title: string;
  description?: string | null;
  intro_text?: string | null;
  objectives?: string[];
  summary_points?: string[];
  status?: "draft" | "published" | "archived";
  xp_reward?: number;
  cover_url?: string | null;
  steps?: PortStep[];
};

export type PortUnit = {
  id?: string;
  number: number;
  name?: string;
  emoji?: string;
  color?: string;
  description?: string | null;
  cover_url?: string | null;
  order_index?: number;
  lessons?: PortLesson[];
};

export type PortBundle = {
  course?: { id?: string; title?: string; slug?: string; article?: string };
  units: PortUnit[];
};

const MOODS = ["neutral", "happy", "sad", "surprised", "thinking", "excited"];

/* ------------------------------------------------------------------ */
/* Export                                                             */
/* ------------------------------------------------------------------ */

/** Builds the editable JSON bundle for a whole course or a single unit. */
export async function exportContent(args: { courseId: string; unitNumber?: number | null }) {
  const { courseId, unitNumber } = args;

  const { data: course, error: cErr } = await supabaseAdmin
    .from("courses")
    .select("id,title,slug,subtitle,emoji,article,character_ids")
    .eq("id", courseId)
    .maybeSingle();
  if (cErr) throw new Error(cErr.message);
  if (!course) throw new Error("الكورس غير موجود");

  const { data: chars } = await supabaseAdmin.from("characters").select("id,name,bio,color").order("name");

  let unitsQ = supabaseAdmin
    .from("units")
    .select("id,number,name,emoji,color,description,cover_url,order_index")
    .eq("course_id", courseId)
    .order("number");
  if (unitNumber != null) unitsQ = unitsQ.eq("number", unitNumber);
  const { data: units, error: uErr } = await unitsQ;
  if (uErr) throw new Error(uErr.message);

  let lessonsQ = supabaseAdmin
    .from("lessons")
    .select("id,unit,order_index,title,description,intro_text,objectives,summary_points,status,xp_reward,cover_url")
    .eq("course_id", courseId)
    .order("unit")
    .order("order_index");
  if (unitNumber != null) lessonsQ = lessonsQ.eq("unit", unitNumber);
  const { data: lessons, error: lErr } = await lessonsQ;
  if (lErr) throw new Error(lErr.message);

  const lessonIds = (lessons ?? []).map((l) => l.id);
  const steps: Record<string, unknown>[] = [];
  for (let i = 0; i < lessonIds.length; i += 50) {
    const slice = lessonIds.slice(i, i + 50);
    if (!slice.length) continue;
    const { data, error } = await supabaseAdmin
      .from("lesson_steps")
      .select("id,lesson_id,order_index,kind,content,media_url,options,character_id,mood,admin_note")
      .in("lesson_id", slice)
      .order("order_index");
    if (error) throw new Error(error.message);
    steps.push(...((data ?? []) as Record<string, unknown>[]));
  }

  const charName = new Map((chars ?? []).map((c) => [c.id, c.name]));
  const stepsByLesson = new Map<string, Record<string, unknown>[]>();
  for (const s of steps) {
    const key = String(s["lesson_id"]);
    if (!stepsByLesson.has(key)) stepsByLesson.set(key, []);
    stepsByLesson.get(key)!.push(s);
  }

  const unitList: PortUnit[] = (units ?? []).map((u) => ({
    id: u.id,
    number: u.number,
    name: u.name,
    emoji: u.emoji,
    color: u.color,
    description: u.description,
    cover_url: u.cover_url,
    order_index: u.order_index,
    lessons: (lessons ?? [])
      .filter((l) => l.unit === u.number)
      .map((l) => ({
        id: l.id,
        order_index: l.order_index,
        title: l.title,
        description: l.description,
        intro_text: l.intro_text,
        objectives: Array.isArray(l.objectives) ? (l.objectives as string[]) : [],
        summary_points: Array.isArray(l.summary_points) ? (l.summary_points as string[]) : [],
        status: l.status as PortLesson["status"],
        xp_reward: l.xp_reward,
        cover_url: l.cover_url,
        steps: (stepsByLesson.get(l.id) ?? []).map((s) => ({
          order: Number(s["order_index"] ?? 0),
          kind: String(s["kind"] ?? "text") as StepKind,
          character: s["character_id"] ? (charName.get(String(s["character_id"])) ?? null) : null,
          character_id: (s["character_id"] as string | null) ?? null,
          mood: String(s["mood"] ?? "neutral"),
          content: (s["content"] as string | null) ?? "",
          media_url: (s["media_url"] as string | null) ?? null,
          admin_note: (s["admin_note"] as string | null) ?? null,
          options: (s["options"] ?? null) as PortJson,
        })),
      })),
  }));

  // Lessons that belong to units that were never created as rows still get exported.
  const known = new Set(unitList.map((u) => u.number));
  for (const l of lessons ?? []) {
    if (known.has(l.unit)) continue;
    known.add(l.unit);
    unitList.push({ number: l.unit, name: `وحدة ${l.unit}`, lessons: [] });
  }

  return {
    _instructions_for_ai:
      "هذا ملف محتوى منصة kodo. عدّل أو أضف دروسًا ورسائل داخل units[].lessons[].steps[] والتزم بالقواعد: " +
      "كل درس من 15 إلى 20 رسالة مترابطة بشرح مبسط وممتع وفيه معلومة جديدة، " +
      "واستخدم أسماء الشخصيات المتاحة أدناه في الحقل character، والمشاعر المتاحة في الحقل mood. " +
      "لا تحذف الحقل id من الدروس الموجودة حتى لا تُنشأ نسخ مكرّرة.",
    characters_guide: (chars ?? []).map((c) => ({ id: c.id, name: c.name, bio: c.bio })),
    supported_moods: MOODS,
    step_types_guide: {
      text: '{ "kind": "text", "character": "أ. إبراهيم", "mood": "happy", "content": "نص الرسالة" }',
      question:
        '{ "kind": "question", "content": "نص السؤال", "options": { "choices": ["خيار 1", "خيار 2"], "answer": 0 } }',
      image:
        '{ "kind": "image", "content": "تعليق مع الصورة", "admin_note": "وصف الصورة المطلوبة وفائدتها", "media_url": null }',
      code: '{ "kind": "text", "content": "مهمة الكود", "options": { "code": true, "starter": "// اكتب هنا" } }',
    },
    scope: unitNumber != null ? { type: "unit", unit: unitNumber } : { type: "course" },
    course: {
      id: course.id,
      title: course.title,
      slug: course.slug,
      article: course.article,
    },
    units: unitList,
  };
}

/* ------------------------------------------------------------------ */
/* Snapshot helpers                                                   */
/* ------------------------------------------------------------------ */

async function rawSnapshot(courseId: string, unitNumber?: number | null) {
  let unitsQ = supabaseAdmin.from("units").select("*").eq("course_id", courseId);
  if (unitNumber != null) unitsQ = unitsQ.eq("number", unitNumber);
  const { data: units, error: uErr } = await unitsQ;
  if (uErr) throw new Error(uErr.message);

  let lessonsQ = supabaseAdmin.from("lessons").select("*").eq("course_id", courseId);
  if (unitNumber != null) lessonsQ = lessonsQ.eq("unit", unitNumber);
  const { data: lessons, error: lErr } = await lessonsQ;
  if (lErr) throw new Error(lErr.message);

  const ids = (lessons ?? []).map((l) => l.id);
  const steps: Record<string, unknown>[] = [];
  for (let i = 0; i < ids.length; i += 50) {
    const slice = ids.slice(i, i + 50);
    if (!slice.length) continue;
    const { data, error } = await supabaseAdmin.from("lesson_steps").select("*").in("lesson_id", slice);
    if (error) throw new Error(error.message);
    steps.push(...((data ?? []) as Record<string, unknown>[]));
  }
  return { units: units ?? [], lessons: lessons ?? [], steps };
}

async function saveBackup(args: {
  courseId: string;
  unitNumber?: number | null;
  label: string;
  userId: string;
}) {
  const snap = await rawSnapshot(args.courseId, args.unitNumber);
  const { data, error } = await supabaseAdmin
    .from("content_backups")
    .insert({
      course_id: args.courseId,
      scope: args.unitNumber != null ? "unit" : "course",
      unit_number: args.unitNumber ?? null,
      label: args.label,
      snapshot: snap as never,
      stats: { units: snap.units.length, lessons: snap.lessons.length, steps: snap.steps.length } as never,
      created_by: args.userId,
    } as never)
    .select("id")
    .single();
  if (error) throw new Error(error.message);
  return { backupId: (data as { id: string }).id, stats: { units: snap.units.length, lessons: snap.lessons.length, steps: snap.steps.length } };
}

/* ------------------------------------------------------------------ */
/* Import                                                             */
/* ------------------------------------------------------------------ */

function normStep(s: PortStep, order: number, charByName: Map<string, string>, lessonId: string) {
  const kindRaw = (s.kind ?? "text") as string;
  const kind: StepKind = (["text", "image", "video", "question", "simulation"] as string[]).includes(kindRaw)
    ? (kindRaw as StepKind)
    : "text";
  const name = (s.character ?? "").trim();
  const charId = s.character_id ?? (name ? (charByName.get(name) ?? charByName.get(name.replace(/^أ\.\s*/, "")) ?? null) : null);
  const mood = MOODS.includes(String(s.mood)) ? String(s.mood) : "neutral";
  return {
    lesson_id: lessonId,
    order_index: s.order ?? order,
    kind,
    content: s.content ?? "",
    media_url: s.media_url ?? null,
    options: (s.options ?? null) as never,
    character_id: charId,
    mood,
    admin_note: s.admin_note ?? s.image_note ?? null,
  };
}

/** Applies an edited bundle. Takes an automatic backup first so it can be undone. */
export async function importContent(args: {
  courseId: string;
  bundle: PortBundle;
  unitNumber?: number | null;
  dryRun: boolean;
  userId: string;
}) {
  const { courseId, bundle, dryRun, userId } = args;
  const units = Array.isArray(bundle.units) ? bundle.units : [];
  if (!units.length) throw new Error("الملف لا يحتوي وحدات");

  const counts = {
    units: units.length,
    lessonsUpdated: 0,
    lessonsCreated: 0,
    steps: 0,
  };

  const { data: existingLessons } = await supabaseAdmin
    .from("lessons")
    .select("id,unit,order_index,title")
    .eq("course_id", courseId);
  const byId = new Map((existingLessons ?? []).map((l) => [l.id, l]));
  const byKey = new Map((existingLessons ?? []).map((l) => [`${l.unit}|${l.order_index}`, l]));
  const byTitle = new Map((existingLessons ?? []).map((l) => [`${l.unit}|${l.title.trim()}`, l]));

  for (const u of units) {
    for (let i = 0; i < (u.lessons ?? []).length; i++) {
      const l = (u.lessons ?? [])[i]!;
      const key = `${u.number}|${l.order_index ?? i + 1}`;
      const match =
        (l.id && byId.get(l.id)) || byKey.get(key) || byTitle.get(`${u.number}|${(l.title ?? "").trim()}`);
      if (match) counts.lessonsUpdated++;
      else counts.lessonsCreated++;
      counts.steps += (l.steps ?? []).length;
    }
  }

  if (dryRun) return { preview: counts, backupId: null as string | null };

  const backup = await saveBackup({
    courseId,
    unitNumber: args.unitNumber ?? null,
    label: `قبل استيراد ${args.unitNumber != null ? `وحدة ${args.unitNumber}` : "الكورس"}`,
    userId,
  });

  const { data: chars } = await supabaseAdmin.from("characters").select("id,name");
  const charByName = new Map<string, string>();
  for (const c of chars ?? []) {
    charByName.set(c.name.trim(), c.id);
    charByName.set(c.name.trim().replace(/^أ\.\s*/, ""), c.id);
  }

  for (const u of units) {
    // Unit row: create when missing, update basic info when present.
    const { data: unitRow } = await supabaseAdmin
      .from("units")
      .select("id")
      .eq("course_id", courseId)
      .eq("number", u.number)
      .maybeSingle();
    const unitPayload = {
      course_id: courseId,
      number: u.number,
      name: u.name ?? `وحدة ${u.number}`,
      emoji: u.emoji ?? "📘",
      color: u.color ?? "#2563eb",
      description: u.description ?? null,
      cover_url: u.cover_url ?? null,
      order_index: u.order_index ?? u.number,
    };
    if (unitRow) await supabaseAdmin.from("units").update(unitPayload as never).eq("id", (unitRow as { id: string }).id);
    else await supabaseAdmin.from("units").insert(unitPayload as never);

    const lessons = u.lessons ?? [];
    for (let i = 0; i < lessons.length; i++) {
      const l = lessons[i]!;
      const orderIndex = l.order_index ?? i + 1;
      const match =
        (l.id && byId.get(l.id)) ||
        byKey.get(`${u.number}|${orderIndex}`) ||
        byTitle.get(`${u.number}|${(l.title ?? "").trim()}`);

      const payload = {
        course_id: courseId,
        unit: u.number,
        order_index: orderIndex,
        title: (l.title ?? "").trim() || `درس ${orderIndex}`,
        description: l.description ?? "",
        intro_text: l.intro_text ?? "",
        objectives: (l.objectives ?? []) as never,
        summary_points: (l.summary_points ?? []) as never,
        status: l.status ?? "draft",
        xp_reward: l.xp_reward ?? 10,
        cover_url: l.cover_url ?? null,
      };

      let lessonId: string;
      if (match) {
        lessonId = match.id;
        const { error } = await supabaseAdmin.from("lessons").update(payload as never).eq("id", lessonId);
        if (error) throw new Error(error.message);
      } else {
        const { data: created, error } = await supabaseAdmin
          .from("lessons")
          .insert(payload as never)
          .select("id")
          .single();
        if (error) throw new Error(error.message);
        lessonId = (created as { id: string }).id;
      }

      const steps = l.steps ?? [];
      if (steps.length) {
        await supabaseAdmin.from("lesson_steps").delete().eq("lesson_id", lessonId);
        const rows = steps.map((s, idx) => normStep(s, idx + 1, charByName, lessonId));
        for (let k = 0; k < rows.length; k += 100) {
          const { error } = await supabaseAdmin.from("lesson_steps").insert(rows.slice(k, k + 100) as never);
          if (error) throw new Error(error.message);
        }
      }
    }
  }

  if (bundle.course?.article) {
    await supabaseAdmin.from("courses").update({ article: bundle.course.article } as never).eq("id", courseId);
  }

  return { applied: counts, backupId: backup.backupId };
}

/* ------------------------------------------------------------------ */
/* Backups / undo                                                     */
/* ------------------------------------------------------------------ */

export async function listBackups(courseId?: string | null) {
  let q = supabaseAdmin
    .from("content_backups")
    .select("id,course_id,scope,unit_number,label,stats,restored_at,created_at")
    .order("created_at", { ascending: false })
    .limit(50);
  if (courseId) q = q.eq("course_id", courseId);
  const { data, error } = await q;
  if (error) throw new Error(error.message);
  return data ?? [];
}

/** Puts the course (or unit) back exactly as it was before the chosen import. */
export async function restoreBackup(backupId: string, userId: string) {
  const { data: row, error } = await supabaseAdmin
    .from("content_backups")
    .select("id,course_id,unit_number,snapshot")
    .eq("id", backupId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!row) throw new Error("النسخة غير موجودة");

  const b = row as { course_id: string; unit_number: number | null; snapshot: unknown };
  const snap = b.snapshot as {
    units: Record<string, unknown>[];
    lessons: Record<string, unknown>[];
    steps: Record<string, unknown>[];
  };

  // Safety net: keep a snapshot of the current state before undoing.
  await saveBackup({ courseId: b.course_id, unitNumber: b.unit_number, label: "قبل التراجع", userId });

  const keepUnits = new Set(snap.units.map((u) => String(u["id"])));
  const keepLessons = new Set(snap.lessons.map((l) => String(l["id"])));

  // Remove anything the import added inside the backed-up scope.
  let curLessonsQ = supabaseAdmin.from("lessons").select("id").eq("course_id", b.course_id);
  if (b.unit_number != null) curLessonsQ = curLessonsQ.eq("unit", b.unit_number);
  const { data: curLessons } = await curLessonsQ;
  const extraLessons = (curLessons ?? []).map((l) => l.id).filter((id) => !keepLessons.has(id));
  if (extraLessons.length) await supabaseAdmin.from("lessons").delete().in("id", extraLessons);

  let curUnitsQ = supabaseAdmin.from("units").select("id").eq("course_id", b.course_id);
  if (b.unit_number != null) curUnitsQ = curUnitsQ.eq("number", b.unit_number);
  const { data: curUnits } = await curUnitsQ;
  const extraUnits = (curUnits ?? []).map((u) => u.id).filter((id) => !keepUnits.has(id));
  if (extraUnits.length) await supabaseAdmin.from("units").delete().in("id", extraUnits);

  if (snap.units.length) {
    const { error: uErr } = await supabaseAdmin.from("units").upsert(snap.units as never, { onConflict: "id" });
    if (uErr) throw new Error(uErr.message);
  }
  if (snap.lessons.length) {
    const { error: lErr } = await supabaseAdmin.from("lessons").upsert(snap.lessons as never, { onConflict: "id" });
    if (lErr) throw new Error(lErr.message);
  }

  const lessonIds = [...keepLessons];
  for (let i = 0; i < lessonIds.length; i += 50) {
    const slice = lessonIds.slice(i, i + 50);
    if (slice.length) await supabaseAdmin.from("lesson_steps").delete().in("lesson_id", slice);
  }
  for (let i = 0; i < snap.steps.length; i += 100) {
    const { error: sErr } = await supabaseAdmin.from("lesson_steps").insert(snap.steps.slice(i, i + 100) as never);
    if (sErr) throw new Error(sErr.message);
  }

  await supabaseAdmin
    .from("content_backups")
    .update({ restored_at: new Date().toISOString() } as never)
    .eq("id", backupId);

  return { units: snap.units.length, lessons: snap.lessons.length, steps: snap.steps.length };
}
