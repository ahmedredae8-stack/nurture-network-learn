import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const providerSchema = z.enum(["lovable", "openai", "gemini", "openrouter"]);

/** Current factory AI provider/model (admin only, never returns the key). */
export const getAiSettings = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { assertAdminId } = await import("./admin-guard.server");
    const { readAiSettings } = await import("./ai-settings.server");
    await assertAdminId((context as { userId: string }).userId);
    return readAiSettings();
  });

/** Save provider/model, and optionally store or clear the private API key. */
export const saveAiSettings = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) =>
    z
      .object({
        provider: providerSchema,
        model: z.string().max(120).default(""),
        apiKey: z.string().max(400).nullable().optional(),
      })
      .parse(data),
  )
  .middleware([requireSupabaseAuth])
  .handler(async ({ data, context }) => {
    const { assertAdminId } = await import("./admin-guard.server");
    const { writeAiSettings } = await import("./ai-settings.server");
    await assertAdminId((context as { userId: string }).userId);
    return writeAiSettings(data);
  });
