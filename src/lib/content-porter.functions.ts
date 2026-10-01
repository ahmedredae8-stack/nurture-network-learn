import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/** Download a whole course or a single unit as an editable JSON bundle. */
export const exportCourseContent = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) =>
    z
      .object({
        courseId: z.string().uuid(),
        unitNumber: z.number().int().nullable().default(null),
      })
      .parse(data),
  )
  .middleware([requireSupabaseAuth])
  .handler(async ({ data, context }) => {
    const { assertAdminId } = await import("./admin-guard.server");
    const { exportContent } = await import("./content-porter.server");
    await assertAdminId((context as { userId: string }).userId);
    return exportContent({ courseId: data.courseId, unitNumber: data.unitNumber });
  });

/** Apply an edited bundle (or just preview what would change). */
export const importCourseContent = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) =>
    z
      .object({
        courseId: z.string().uuid(),
        json: z.string().min(2),
        unitNumber: z.number().int().nullable().default(null),
        dryRun: z.boolean().default(true),
      })
      .parse(data),
  )
  .middleware([requireSupabaseAuth])
  .handler(async ({ data, context }) => {
    const { assertAdminId } = await import("./admin-guard.server");
    const { importContent } = await import("./content-porter.server");
    const userId = (context as { userId: string }).userId;
    await assertAdminId(userId);
    let bundle: unknown;
    try {
      bundle = JSON.parse(data.json);
    } catch {
      throw new Error("صيغة الملف غير صحيحة — تأكد أنه JSON سليم");
    }
    return importContent({
      courseId: data.courseId,
      bundle: bundle as never,
      unitNumber: data.unitNumber,
      dryRun: data.dryRun,
      userId,
    });
  });

/** History of every import, newest first. */
export const listContentBackups = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) =>
    z.object({ courseId: z.string().uuid().nullable().default(null) }).parse(data),
  )
  .middleware([requireSupabaseAuth])
  .handler(async ({ data, context }) => {
    const { assertAdminId } = await import("./admin-guard.server");
    const { listBackups } = await import("./content-porter.server");
    await assertAdminId((context as { userId: string }).userId);
    return listBackups(data.courseId);
  });

/** Undo a previous import by restoring its snapshot. */
export const restoreContentBackup = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => z.object({ backupId: z.string().uuid() }).parse(data))
  .middleware([requireSupabaseAuth])
  .handler(async ({ data, context }) => {
    const { assertAdminId } = await import("./admin-guard.server");
    const { restoreBackup } = await import("./content-porter.server");
    const userId = (context as { userId: string }).userId;
    await assertAdminId(userId);
    return restoreBackup(data.backupId, userId);
  });
